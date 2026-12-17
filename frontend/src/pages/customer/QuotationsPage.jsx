import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, FileText, RefreshCw, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchQuotations } from '../../services/quotationService.js';

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
});

function QuotationsPage() {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  const loadQuotations = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchQuotations({ page: 1, limit: 50 }, { signal });
      setQuotations(response.data);
    } catch (requestError) {
      if (requestError.name !== 'CanceledError') {
        setError(requestError.response?.data?.message || 'Quotation history could not be loaded.');
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadQuotations(controller.signal);
    return () => controller.abort();
  }, [loadQuotations, retry]);

  return (
    <section className="account-page">
      <div className="container">
        <div className="account-breadcrumb"><Link to="/">Home</Link><span>/</span><span>My quotations</span></div>
        <div className="account-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> Your account</span>
            <h1>My quotations</h1>
            <p>Review your sourcing enquiries and their current status.</p>
          </div>
          <Link className="button button-outline account-heading-action" to="/quotations/new">Request a quotation <ArrowRight size={15} /></Link>
        </div>

        {loading && <div className="account-state" role="status">Loading your quotation history…</div>}
        {!loading && error && (
          <div className="account-error" role="alert">
            <ShieldAlert size={18} /><span>{error}</span>
            <button type="button" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={14} /> Try again</button>
          </div>
        )}
        {!loading && !error && quotations.length === 0 && (
          <div className="account-empty">
            <span><FileText size={26} /></span>
            <h2>No quotation requests yet</h2>
            <p>Submitted sourcing enquiries will appear here. A request is not a supplier quote or price commitment.</p>
            <Link className="button button-primary" to="/products">Browse packaging <ArrowRight size={15} /></Link>
          </div>
        )}
        {!loading && !error && quotations.length > 0 && (
          <div className="account-record-list">
            {quotations.map((quotation) => (
              <article className="account-record" key={quotation._id}>
                <div className="account-record-top">
                  <div><span className="account-record-label">Quotation request</span><h2>{quotation.quotationNumber}</h2></div>
                  <span className={`record-status status-${quotation.status.toLowerCase()}`}>{quotation.status}</span>
                </div>
                <div className="account-record-meta">
                  <span>{dateFormatter.format(new Date(quotation.createdAt))}</span>
                  <span>{quotation.products.length} {quotation.products.length === 1 ? 'product' : 'products'}</span>
                  <strong>{quotation.requiredQuantity.toLocaleString('en-IN')} units requested</strong>
                </div>
                <ul className="quote-record-products">{quotation.products.map((product) => <li key={product.productId}>{product.name} — {product.quantity.toLocaleString('en-IN')} units{product.isDemoData ? ' · demo listing' : ''}</li>)}</ul>
                <Link to={`/account/quotations/${encodeURIComponent(quotation.quotationNumber)}`}>View request <ArrowRight size={14} /></Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default QuotationsPage;
