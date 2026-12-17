import { useEffect, useState } from 'react';
import { ArrowLeft, CircleCheck, CircleDashed, PackageCheck, ShieldAlert } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { fetchOrder } from '../../services/orderService.js';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const ORDER_STAGES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

function OrderDetailPage() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetchOrder(orderNumber, { signal: controller.signal })
      .then((response) => setOrder(response.data))
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') {
          setError(requestError.response?.data?.message || 'Order details could not be loaded.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [orderNumber]);

  if (loading) return <div className="account-page"><div className="container account-state" role="status">Loading order request…</div></div>;
  if (error || !order) {
    return (
      <div className="account-page">
        <div className="container account-error" role="alert"><ShieldAlert size={18} />{error || 'Order not found.'}</div>
      </div>
    );
  }

  const currentStageIndex = ORDER_STAGES.indexOf(order.status);
  const hasDemoItems = order.items.some((item) => item.isDemoData);

  return (
    <section className="account-page">
      <div className="container">
        <div className="account-breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/account/orders">My orders</Link><span>/</span><span>{order.orderNumber}</span></div>
        <div className="account-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> Order request</span>
            <h1>{order.orderNumber}</h1>
            <p>Submitted {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(order.createdAt))}</p>
          </div>
          <span className={`record-status status-${order.status.toLowerCase()}`}>{order.status}</span>
        </div>

        {order.status === 'Cancelled' ? (
          <div className="account-notice"><ShieldAlert size={18} /><span>This request was cancelled. Contact EcoPack if you need help.</span></div>
        ) : (
          <div className="order-progress" aria-label={`Order status: ${order.status}`}>
            {ORDER_STAGES.map((stage, index) => {
              const complete = currentStageIndex >= index;
              return (
                <div className={`order-progress-step${complete ? ' is-complete' : ''}`} key={stage}>
                  <span>{complete ? <CircleCheck size={17} /> : <CircleDashed size={17} />}</span>
                  <strong>{stage}</strong>
                </div>
              );
            })}
          </div>
        )}

        <div className="order-detail-layout">
          <section className="account-panel">
            <h2>Requested products</h2>
            <div className="order-product-list">
              {order.items.map((item) => (
                <div className="order-product-row" key={item.productId}>
                  <div><strong>{item.name}</strong><span>{item.quantity.toLocaleString('en-IN')} units × {currency.format(item.unitPrice)} / unit</span>{item.isDemoData && <small>Illustrative listing and price</small>}</div>
                  <strong>{currency.format(item.lineTotal)}</strong>
                </div>
              ))}
            </div>
            <div className="order-total-row"><span>Estimated product total</span><strong>{currency.format(order.total)}</strong></div>
            <p className="account-disclaimer">No payment was processed. This is an order request, not a confirmed supplier commitment. Stock is not reserved; supplier availability, delivery, and final price require confirmation.</p>
            {hasDemoItems && <p className="account-disclaimer">Demonstration product pricing and stock are illustrative pending supplier verification.</p>}
          </section>

          <aside className="account-panel">
            <h2>Delivery details</h2>
            <address className="order-address">
              <strong>{order.deliveryAddress.customerName}</strong>
              <span>{order.deliveryAddress.businessName}</span>
              <span>{order.deliveryAddress.address}</span>
              <span>{order.deliveryAddress.city}, {order.deliveryAddress.state} {order.deliveryAddress.pinCode}</span>
              <span>{order.deliveryAddress.phone}</span>
              <span>{order.deliveryAddress.email}</span>
            </address>
            {order.notes && <div className="order-notes"><strong>Notes</strong><p>{order.notes}</p></div>}
          </aside>
        </div>

        <Link className="account-back-link" to="/account/orders"><ArrowLeft size={15} /> Back to my orders <PackageCheck size={15} /></Link>
      </div>
    </section>
  );
}

export default OrderDetailPage;
