import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { fetchQuotation } from '../../services/quotationService.js';

function QuotationDetailPage() {
  const { quotationNumber } = useParams();
  const [quotation, setQuotation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetchQuotation(quotationNumber, { signal: controller.signal })
      .then((response) => setQuotation(response.data))
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') {
          setError(requestError.response?.data?.message || 'Quotation details could not be loaded.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [quotationNumber]);

  if (loading) return <div className="account-page"><div className="container account-state" role="status">Loading quotation request…</div></div>;
  if (error || !quotation) {
    return <div className="account-page"><div className="container account-error" role="alert"><ShieldAlert size={18} />{error || 'Quotation request not found.'}</div></div>;
  }

  return (
    <section className="account-page">
      <div className="container">
        <div className="account-breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/account/quotations">My quotations</Link><span>/</span><span>{quotation.quotationNumber}</span></div>
        <div className="account-heading">
          <div><span className="eyebrow"><span className="eyebrow-line" /> Quotation request</span><h1>{quotation.quotationNumber}</h1><p>Submitted {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(quotation.createdAt))}</p></div>
          <span className={`record-status status-${quotation.status.toLowerCase()}`}>{quotation.status}</span>
        </div>
        <div className="order-detail-layout">
          <section className="account-panel">
            <h2>Requested products</h2>
            <div className="order-product-list">
              {quotation.products.map((product) => (
                <div className="order-product-row" key={product.productId}>
                  <div><strong>{product.name}</strong><span>{product.quantity.toLocaleString('en-IN')} units requested</span>{product.isDemoData && <small>Demonstration listing; requires supplier verification.</small>}</div>
                </div>
              ))}
            </div>
            <p className="account-disclaimer">{quotation.requiredQuantity.toLocaleString('en-IN')} total units requested. This is a sourcing enquiry; price, stock, and supplier commitment are not confirmed.</p>
          </section>
          <section className="account-panel quote-request-detail">
            <h2>Requirements and message</h2>
            <dl>
              <dt>Customization requirements</dt>
              <dd>{quotation.customizationRequirements || 'None specified'}</dd>
              <dt>Message</dt>
              <dd>{quotation.message || 'None specified'}</dd>
            </dl>
          </section>
        </div>
        <Link className="account-back-link" to="/account/quotations"><ArrowLeft size={15} /> Back to my quotations</Link>
      </div>
    </section>
  );
}

export default QuotationDetailPage;
