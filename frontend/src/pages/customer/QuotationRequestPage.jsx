import { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldAlert, Trash2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { createQuotation } from '../../services/quotationService.js';

function getInitialItems(locationItems, cartItems) {
  const items = Array.isArray(locationItems) && locationItems.length > 0
    ? locationItems
    : cartItems;
  return items
    .filter((item) => item?.product?._id && Number.isInteger(item.quantity))
    .map(({ product, quantity }) => ({ product, quantity }));
}

function QuotationRequestPage() {
  const location = useLocation();
  const { items: cartItems } = useCart();
  const [products, setProducts] = useState(() => getInitialItems(location.state?.items, cartItems));
  const [customizationRequirements, setCustomizationRequirements] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [quotation, setQuotation] = useState(null);

  const updateQuantity = (productId, value) => {
    setError('');
    const quantity = value === '' ? '' : Number(value);
    setProducts((current) => current.map((item) => (
      item.product._id === productId ? { ...item, quantity } : item
    )));
  };

  const removeProduct = (productId) => {
    setError('');
    setProducts((current) => current.filter((item) => item.product._id !== productId));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await createQuotation({
        products: products.map(({ product, quantity }) => ({
          productId: product._id,
          quantity,
        })),
        customizationRequirements,
        message,
      });
      setQuotation(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Quotation request could not be submitted.');
    } finally {
      setSubmitting(false);
    }
  };

  if (quotation) {
    return (
      <section className="account-page">
        <div className="container">
          <div className="account-success" role="status">
            <span><ShieldAlert size={25} /></span>
            <span className="eyebrow"><span className="eyebrow-line" /> Request submitted</span>
            <h1>Quotation request received</h1>
            <p>Your reference is <strong>{quotation.quotationNumber}</strong>. EcoPack has saved your request; a price and supplier commitment have not yet been provided.</p>
            <div className="account-success-actions">
              <Link className="button button-primary" to="/account/quotations">View my quotations <ArrowRight size={15} /></Link>
              <Link className="button button-outline" to="/products">Continue browsing</Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="account-page">
        <div className="container account-empty">
          <span><ShieldAlert size={26} /></span>
          <h1>Select products for a quotation</h1>
          <p>Request a quote from a product page, or add products to your cart first.</p>
          <Link className="button button-primary" to="/products">Browse packaging <ArrowRight size={15} /></Link>
        </div>
      </section>
    );
  }

  return (
    <section className="account-page">
      <div className="container">
        <div className="account-breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/cart">Your cart</Link><span>/</span><span>Request a quotation</span></div>
        <div className="account-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> Sourcing enquiry</span>
            <h1>Request a quotation</h1>
            <p>Share quantities and requirements for EcoPack to review.</p>
          </div>
        </div>

        {error && <div className="account-error" role="alert"><ShieldAlert size={18} /><span>{error}</span></div>}

        <form className="quote-layout" onSubmit={handleSubmit}>
          <section className="account-panel">
            <div className="quote-products-heading"><h2>Products and quantities</h2><Link to="/products">Add or change products</Link></div>
            <div className="quote-product-list">
              {products.map(({ product, quantity }) => (
                <div className="quote-product-row" key={product._id}>
                  <div><strong>{product.name}</strong><span>{product.category} · MOQ {product.minimumOrderQuantity.toLocaleString('en-IN')}</span>{product.isDemoData && <small>Demonstration listing; details require supplier confirmation.</small>}</div>
                  <label className="quote-quantity">
                    <span className="visually-hidden">{product.name} quantity</span>
                    <input
                      type="number"
                      min={product.minimumOrderQuantity}
                      max={1000000}
                      value={quantity}
                      onChange={(event) => updateQuantity(product._id, event.target.value)}
                      required
                      aria-label={`${product.name} requested quantity`}
                    />
                    <small>units</small>
                  </label>
                  <button type="button" className="cart-remove-button" aria-label={`Remove ${product.name}`} onClick={() => removeProduct(product._id)}><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            <p className="quote-form-note">Quotation quantities are requests for sourcing review. They are not confirmed as available stock.</p>
          </section>

          <section className="account-panel quote-requirements">
            <h2>Requirements</h2>
            <label className="checkout-field">
              <span>Customization requirements</span>
              <textarea rows="4" maxLength={1000} value={customizationRequirements} onChange={(event) => setCustomizationRequirements(event.target.value)} placeholder="Branding, dimensions, print area, or other requirements" />
            </label>
            <label className="checkout-field">
              <span>Message <small>(add a message or describe customizations)</small></span>
              <textarea rows="4" maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tell us about your business needs, delivery location, or timing." />
            </label>
            <div className="account-notice"><ShieldAlert size={16} /><span>This sends a sourcing enquiry to EcoPack. No product price or supplier commitment is generated here.</span></div>
            <div className="quote-submit-row">
              <Link to="/cart"><ArrowLeft size={15} /> Return to cart</Link>
              <button className="button button-primary" type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit quotation request'} {!submitting && <ArrowRight size={15} />}
              </button>
            </div>
          </section>
        </form>
      </div>
    </section>
  );
}

export default QuotationRequestPage;
