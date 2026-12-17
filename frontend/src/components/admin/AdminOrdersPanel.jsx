import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, Truck } from 'lucide-react';
import { fetchAdminOrders, updateAdminOrderStatus } from '../../services/adminService.js';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const ALLOWED_NEXT_STATUS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};
const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const dateFormatter = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

function AdminOrdersPanel() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);

  const loadOrders = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchAdminOrders({
        page: 1,
        limit: 100,
        ...(statusFilter ? { status: statusFilter } : {}),
      }, { signal });
      setOrders(response.data);
    } catch (requestError) {
      if (requestError.name !== 'CanceledError') {
        setError(requestError.response?.data?.message || 'Order requests could not be loaded.');
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders, retry]);

  const changeStatus = async (order, status) => {
    setError('');
    setNotice('');
    setUpdating(order.orderNumber);
    try {
      const response = await updateAdminOrderStatus(order.orderNumber, status);
      setOrders((current) => current.map((item) => (
        item.orderNumber === order.orderNumber ? { ...item, status: response.data.status } : item
      )));
      setNotice(`${order.orderNumber} moved to ${response.data.status}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Order status could not be updated.');
    } finally {
      setUpdating('');
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div><h2>Order management</h2><p>Review customer details and move requests through permitted status transitions.</p></div>
        <label className="admin-filter-label">Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
      </div>
      {(error || notice) && <div className={error ? 'admin-panel-error' : 'admin-panel-notice'} role={error ? 'alert' : 'status'}>{error ? <ShieldAlert size={16} /> : <Truck size={16} />}{error || notice}</div>}
      {loading ? <div className="admin-panel-state" role="status">Loading orders…</div> : error && orders.length === 0 ? (
        <div className="admin-panel-state"><button className="admin-retry-button" type="button" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={14} /> Retry</button></div>
      ) : orders.length === 0 ? <div className="admin-panel-state">No order requests match this filter.</div> : (
        <div className="admin-record-list">
          {orders.map((order) => {
            const customer = order.userId || {};
            const nextStatuses = ALLOWED_NEXT_STATUS[order.status] || [];
            return (
              <article className="admin-order-card admin-card" key={order._id}>
                <div className="admin-order-heading">
                  <div><span className="admin-record-kicker">Order request · {dateFormatter.format(new Date(order.createdAt))}</span><h3>{order.orderNumber}</h3></div>
                  <div className="admin-order-status-control">
                    <span className={`record-status status-${order.status.toLowerCase()}`}>{order.status}</span>
                    <label className="visually-hidden" htmlFor={`order-status-${order._id}`}>Update {order.orderNumber} status</label>
                    <select id={`order-status-${order._id}`} value={order.status} disabled={updating === order.orderNumber || nextStatuses.length === 0} onChange={(event) => changeStatus(order, event.target.value)}>
                      <option value={order.status}>{order.status}</option>
                      {nextStatuses.map((status) => <option key={status}>{status}</option>)}
                    </select>
                  </div>
                </div>
                <div className="admin-order-customer">
                  <div><strong>{customer.businessName || order.deliveryAddress.businessName}</strong><span>{customer.name || order.deliveryAddress.customerName} · {customer.email || order.deliveryAddress.email}</span></div>
                  <div><strong>{currency.format(order.total)} estimated</strong><span>{order.items.length} products · {order.items.reduce((sum, item) => sum + item.quantity, 0).toLocaleString('en-IN')} units</span></div>
                </div>
                <div className="admin-order-items">
                  {order.items.map((item) => <span key={item.productId}>{item.name} × {item.quantity.toLocaleString('en-IN')}{item.isDemoData ? ' · demo price' : ''}</span>)}
                </div>
                <p className="admin-order-address">{order.deliveryAddress.address}, {order.deliveryAddress.city}, {order.deliveryAddress.state} {order.deliveryAddress.pinCode} · {order.deliveryAddress.phone}</p>
                <p className="admin-order-disclaimer">No payment was processed and stock is not reserved. Confirm supplier availability, delivery, and final price before processing.</p>
                {order.notes && <details className="admin-order-notes"><summary>Order notes</summary><p>{order.notes}</p></details>}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AdminOrdersPanel;
