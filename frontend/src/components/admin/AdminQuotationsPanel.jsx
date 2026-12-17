import { useCallback, useEffect, useState } from 'react';
import { FileImage, MessageSquareText, RefreshCw, ShieldAlert } from 'lucide-react';
import {
  fetchAdminQuotation,
  fetchAdminQuotations,
  updateAdminQuotationStatus,
} from '../../services/adminService.js';

const QUOTATION_STATUSES = ['Pending', 'Reviewed', 'Declined', 'Cancelled'];
const ALLOWED_NEXT_STATUS = {
  Pending: ['Reviewed', 'Declined', 'Cancelled'],
  Reviewed: ['Declined', 'Cancelled'],
  Declined: [],
  Cancelled: [],
};
const dateFormatter = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

function AdminQuotationsPanel() {
  const [quotations, setQuotations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updating, setUpdating] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);

  const loadQuotations = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchAdminQuotations({
        page: 1,
        limit: 100,
        ...(statusFilter ? { status: statusFilter } : {}),
      }, { signal });
      setQuotations(response.data);
      setSelected((current) => {
        if (!current) return null;
        const matchingQuotation = response.data.find((item) => (
          item.quotationNumber === current.quotationNumber
        ));
        return matchingQuotation
          ? { ...matchingQuotation, ...current, status: matchingQuotation.status }
          : null;
      });
    } catch (requestError) {
      if (requestError.name !== 'CanceledError') {
        setError(requestError.response?.data?.message || 'Quotation requests could not be loaded.');
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    const controller = new AbortController();
    loadQuotations(controller.signal);
    return () => controller.abort();
  }, [loadQuotations, retry]);

  const openDetails = async (quotationNumber) => {
    setError('');
    setNotice('');
    setDetailLoading(true);
    try {
      const response = await fetchAdminQuotation(quotationNumber);
      setSelected(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Quotation details could not be loaded.');
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async (quotation, status) => {
    setError('');
    setNotice('');
    setUpdating(quotation.quotationNumber);
    try {
      const response = await updateAdminQuotationStatus(quotation.quotationNumber, status);
      setQuotations((current) => current.map((item) => (
        item.quotationNumber === quotation.quotationNumber
          ? { ...item, status: response.data.status }
          : item
      )));
      setSelected((current) => current?.quotationNumber === quotation.quotationNumber
        ? { ...current, status: response.data.status }
        : current);
      setNotice(`${quotation.quotationNumber} moved to ${response.data.status}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Quotation status could not be updated.');
    } finally {
      setUpdating('');
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div><h2>Quotation requests</h2><p>Review bulk sourcing and visual branding enquiries; no printing or price is implied.</p></div>
        <label className="admin-filter-label">Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All statuses</option>
            {QUOTATION_STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
      </div>
      {(error || notice) && <div className={error ? 'admin-panel-error' : 'admin-panel-notice'} role={error ? 'alert' : 'status'}>{error ? <ShieldAlert size={16} /> : <MessageSquareText size={16} />}{error || notice}</div>}
      <div className="admin-quotation-layout">
        <div className="admin-card admin-quotation-list">
          {loading ? <div className="admin-panel-state" role="status">Loading quotations…</div> : error && quotations.length === 0 ? (
            <div className="admin-panel-state"><button className="admin-retry-button" type="button" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={14} /> Retry</button></div>
          ) : quotations.length === 0 ? <div className="admin-panel-state">No quotation requests match this filter.</div> : quotations.map((quotation) => (
            <button type="button" key={quotation._id} className={`admin-quotation-list-item${selected?.quotationNumber === quotation.quotationNumber ? ' is-selected' : ''}`} onClick={() => openDetails(quotation.quotationNumber)}>
              <span><strong>{quotation.quotationNumber}</strong><small>{quotation.userId?.businessName || quotation.userId?.name || 'Customer'} · {dateFormatter.format(new Date(quotation.createdAt))}</small></span>
              <span className={`record-status status-${quotation.status.toLowerCase()}`}>{quotation.status}</span>
            </button>
          ))}
        </div>

        <section className="admin-card admin-quotation-detail" aria-live="polite">
          {detailLoading ? <div className="admin-panel-state" role="status">Loading request details…</div> : !selected ? (
            <div className="admin-panel-state">Select a quotation request to review its details.</div>
          ) : (
            <>
              <div className="admin-card-heading">
                <div><span className="admin-record-kicker">Quotation request · {dateFormatter.format(new Date(selected.createdAt))}</span><h2>{selected.quotationNumber}</h2></div>
                <span className={`record-status status-${selected.status.toLowerCase()}`}>{selected.status}</span>
              </div>
              <div className="admin-quotation-contact">
                <strong>{selected.userId?.businessName || selected.userId?.name || 'Customer'}</strong>
                <span>{selected.userId?.name} · {selected.userId?.email}</span>
                {selected.userId?.phone && <span>{selected.userId.phone}</span>}
              </div>
              <div className="admin-quotation-products">
                <strong>Requested products · {selected.requiredQuantity.toLocaleString('en-IN')} units required</strong>
                {selected.products.map((product) => <span key={product.productId}>{product.name} · requested quantity {product.quantity.toLocaleString('en-IN')}{product.isDemoData ? ' · demo listing' : ''}</span>)}
              </div>
              {selected.message && <div className="admin-quotation-message"><strong>Customer message</strong><p>{selected.message}</p></div>}
              {selected.customizationRequirements && <div className="admin-quotation-message"><strong>Customization requirements</strong><p>{selected.customizationRequirements}</p></div>}
              {selected.branding && (
                <div className="admin-branding-detail">
                  <div><FileImage size={16} /><strong>Branding mockup enquiry</strong></div>
                  <p>{selected.branding.logoFileName} · {selected.branding.logoMimeType} · scale {selected.branding.logoScale.toFixed(2)}× · position {selected.branding.logoPositionX}% / {selected.branding.logoPositionY}%</p>
                  {selected.branding.logoDataUrl && <img src={selected.branding.logoDataUrl} alt="Customer-provided logo for mockup review" />}
                  <small>Preview only. This request does not confirm printability, supplier availability, or production.</small>
                </div>
              )}
              <div className="admin-quotation-actions">
                <label className="admin-filter-label">Update status
                  <select value={selected.status} disabled={updating === selected.quotationNumber || (ALLOWED_NEXT_STATUS[selected.status] || []).length === 0} onChange={(event) => changeStatus(selected, event.target.value)}>
                    <option value={selected.status}>{selected.status}</option>
                    {(ALLOWED_NEXT_STATUS[selected.status] || []).map((status) => <option key={status}>{status}</option>)}
                  </select>
                </label>
                <small>Status updates are administrative tracking only; no quotation price is generated here.</small>
              </div>
            </>
          )}
        </section>
      </div>
    </section>
  );
}

export default AdminQuotationsPanel;
