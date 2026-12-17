import { useState } from 'react';
import { ArrowLeft, ArrowRight, CircleCheck, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { createOrder } from '../../services/orderService.js';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const initialForm = {
  customerName: '',
  businessName: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  notes: '',
};

function CheckoutPage() {
  const { items, subtotal, storageError, clearCart } = useCart();
  const { user } = useAuth();
  const initialPhone = user.phone.replace(/\D/g, '');
  const [form, setForm] = useState({
    ...initialForm,
    customerName: user.name,
    businessName: user.businessName,
    phone: initialPhone.length >= 10 ? initialPhone.slice(-10) : initialPhone,
    email: user.email,
  });
  const [order, setOrder] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (event) => {
    setSubmitError('');
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const response = await createOrder({
        items: items.map(({ product, quantity }) => ({
          productId: product._id,
          quantity,
        })),
        deliveryAddress: {
          customerName: form.customerName,
          businessName: form.businessName,
          phone: form.phone,
          email: form.email,
          address: form.address,
          city: form.city,
          state: form.state,
          pinCode: form.pinCode,
        },
        notes: form.notes,
      });
      setOrder(response.data);
      clearCart();
    } catch (requestError) {
      setSubmitError(requestError.response?.data?.message || requestError.message || 'The order request could not be submitted.');
    } finally {
      setSubmitting(false);
    }
  };

  if (order) {
    return (
      <div className="commerce-page checkout-page">
        <div className="container">
          <div className="order-confirmation" role="status">
            <span className="order-confirmation-icon"><CircleCheck size={27} /></span>
            <span className="eyebrow"><span className="eyebrow-line" /> Request saved</span>
            <h1>Order request submitted</h1>
            <p>Your reference is <strong>{order.orderNumber}</strong>. This request is pending supplier confirmation; no payment was processed and stock has not been reserved.</p>
            <div className="order-confirmation-actions">
              <Link className="button button-primary" to={`/account/orders/${encodeURIComponent(order.orderNumber)}`}>Track request <ArrowRight size={15} /></Link>
              <Link className="button button-outline" to="/account/orders">View my orders</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="commerce-page checkout-page">
        <div className="container commerce-empty-checkout">
          <span className="commerce-empty-mark"><ArrowLeft size={23} /></span>
          <h1>Your cart is empty</h1>
          <p>Add packaging to your cart before entering delivery details.</p>
          <Link className="button button-primary" to="/products">Browse packaging <ArrowRight size={16} /></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="commerce-page checkout-page">
      <div className="container">
        <div className="commerce-breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/cart">Your cart</Link><span>/</span><span>Checkout details</span></div>
        <div className="commerce-heading-row checkout-heading-row">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> Delivery information</span>
            <h1>Checkout details</h1>
            <p>Submit an order request for EcoPack to review.</p>
          </div>
          <div className="checkout-step"><span>01</span> Request details <i /> <span>02</span> Supplier confirmation</div>
        </div>

        {storageError && (
          <div className="commerce-alert" role="alert">
            <ShieldAlert size={16} /><span>{storageError}</span>
          </div>
        )}

        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={submitOrder}>
            <div className="checkout-form-heading">
              <h2>Business & contact</h2>
              <span>Required fields marked with <i>*</i></span>
            </div>
            <div className="checkout-field-grid">
              <label className="checkout-field">
                <span>Customer name <i>*</i></span>
                <input name="customerName" autoComplete="name" value={form.customerName} onChange={updateField} required maxLength={100} />
              </label>
              <label className="checkout-field">
                <span>Business name <i>*</i></span>
                <input name="businessName" autoComplete="organization" value={form.businessName} onChange={updateField} required maxLength={120} />
              </label>
              <label className="checkout-field">
                <span>Phone number <i>*</i></span>
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) => {
                    setSubmitError('');
                    setForm((current) => ({
                      ...current,
                      phone: event.target.value.replace(/\D/g, '').slice(0, 10),
                    }));
                  }}
                  required
                  maxLength={10}
                  pattern="[0-9]{10}"
                  title="Enter a 10-digit phone number."
                />
              </label>
              <label className="checkout-field">
                <span>Email address <i>*</i></span>
                <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required maxLength={254} />
              </label>
            </div>

            <div className="checkout-form-heading checkout-address-heading">
              <h2>Delivery address</h2>
            </div>
            <div className="checkout-field-grid">
              <label className="checkout-field checkout-field-wide">
                <span>Street address <i>*</i></span>
                <textarea name="address" autoComplete="street-address" rows="3" value={form.address} onChange={updateField} required minLength={8} maxLength={300} />
              </label>
              <label className="checkout-field">
                <span>City <i>*</i></span>
                <input name="city" autoComplete="address-level2" value={form.city} onChange={updateField} required maxLength={80} />
              </label>
              <label className="checkout-field">
                <span>State <i>*</i></span>
                <input name="state" autoComplete="address-level1" value={form.state} onChange={updateField} required maxLength={80} />
              </label>
              <label className="checkout-field">
                <span>PIN code <i>*</i></span>
                <input
                  name="pinCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={form.pinCode}
                  onChange={(event) => {
                    const value = event.target.value.replace(/\D/g, '').slice(0, 6);
                    setSubmitError('');
                    setForm((current) => ({ ...current, pinCode: value }));
                  }}
                  required
                  pattern="[1-9][0-9]{5}"
                  title="Enter a valid 6-digit Indian PIN code."
                />
              </label>
              <label className="checkout-field checkout-field-wide">
                <span>Order notes <small>(optional)</small></span>
                <textarea name="notes" rows="3" value={form.notes} onChange={updateField} maxLength={500} placeholder="Delivery instructions or packaging requirements" />
              </label>
            </div>

            {submitError && (
              <div className="commerce-alert" role="alert">
                <ShieldAlert size={16} /><span>{submitError}</span>
              </div>
            )}

            <div className="checkout-review-message">
              <ShieldAlert size={18} />
              <p><strong>This submits an order request, not a confirmed order.</strong><span>Your details are saved to your EcoPack account. No payment is processed and stock is not reserved; supplier availability, delivery, and final price require confirmation.</span></p>
            </div>

            <div className="checkout-form-actions">
              <Link to="/cart"><ArrowLeft size={15} /> Return to cart</Link>
              <button className="button button-primary" type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit order request'} {!submitting && <ArrowRight size={16} />}
              </button>
            </div>
          </form>

          <aside className="checkout-summary">
            <h2>Items in your cart</h2>
            <div className="checkout-summary-items">
              {items.map(({ product, quantity }) => (
                <div className="checkout-summary-item" key={product._id}>
                  <span className="checkout-item-quantity">{quantity.toLocaleString('en-IN')}</span>
                  <div><strong>{product.name}</strong><small>{product.isDemoData ? 'Demo · illustrative price' : `${currency.format(product.price)} / unit`}</small></div>
                  <span>{currency.format(product.price * quantity)}</span>
                </div>
              ))}
            </div>
            <div className="checkout-summary-total"><span>Estimated product total</span><strong>{currency.format(subtotal)}</strong></div>
            <p className="checkout-summary-note">Delivery, taxes, and final supplier pricing are not included. No payment is requested or processed.</p>
            <div className="checkout-privacy-note"><ShieldAlert size={15} /><span>Contact and delivery details are submitted to EcoPack and saved with this request.</span></div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default CheckoutPage;
