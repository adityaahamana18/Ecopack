import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, PackageCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchOrders } from '../../services/orderService.js';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
});

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  const loadOrders = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchOrders({ page: 1, limit: 50 }, { signal });
      setOrders(response.data);
    } catch (requestError) {
      if (requestError.name !== 'CanceledError') {
        setError(requestError.response?.data?.message || 'Order history could not be loaded.');
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders, retry]);

  return (
    <section className="account-page">
      <div className="container">
        <div className="account-breadcrumb"><Link to="/">Home</Link><span>/</span><span>My orders</span></div>
        <div className="account-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> Your account</span>
            <h1>My orders</h1>
            <p>Review submitted requests and follow their current status.</p>
          </div>
          <Link className="button button-outline account-heading-action" to="/products">Browse packaging <ArrowRight size={15} /></Link>
        </div>

        {loading && <div className="account-state" role="status">Loading your order history…</div>}
        {!loading && error && (
          <div className="account-error" role="alert">
            <ShieldAlert size={18} /><span>{error}</span>
            <button type="button" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={14} /> Try again</button>
          </div>
        )}
        {!loading && !error && orders.length === 0 && (
          <div className="account-empty">
            <span><PackageCheck size={26} /></span>
            <h2>No order requests yet</h2>
            <p>When you submit an order request, its status and details will appear here.</p>
            <Link className="button button-primary" to="/products">Explore products <ArrowRight size={15} /></Link>
          </div>
        )}
        {!loading && !error && orders.length > 0 && (
          <div className="account-record-list">
            {orders.map((order) => {
              const hasDemoItems = order.items.some((item) => item.isDemoData);
              return (
                <article className="account-record" key={order._id}>
                  <div className="account-record-top">
                    <div><span className="account-record-label">Order request</span><h2>{order.orderNumber}</h2></div>
                    <span className={`record-status status-${order.status.toLowerCase()}`}>{order.status}</span>
                  </div>
                  <div className="account-record-meta">
                    <span>{dateFormatter.format(new Date(order.createdAt))}</span>
                    <span>{order.items.length} {order.items.length === 1 ? 'product' : 'products'}</span>
                    <strong>{currency.format(order.total)} estimated</strong>
                  </div>
                  {hasDemoItems && <p className="account-record-note">Includes demonstration listing(s); pricing and availability need supplier confirmation.</p>}
                  <Link to={`/account/orders/${encodeURIComponent(order.orderNumber)}`}>View request and status <ArrowRight size={14} /></Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default OrdersPage;
