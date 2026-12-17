import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CircleHelp,
  LoaderCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductVisual from '../../components/product/ProductVisual.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { fetchPackagingRecommendations } from '../../services/assistantService.js';

const BUSINESS_TYPES = [
  'College canteen',
  'Cafe',
  'Restaurant',
  'Bakery',
  'Food startup',
  'Cloud kitchen',
  'Other',
];

const initialForm = {
  foodType: '',
  businessType: '',
  quantity: '',
  budgetPerUnit: '',
  packagingPreferences: '',
};

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function RecommendationCard({ recommendation }) {
  const { addToCart } = useCart();
  const { product } = recommendation;
  const [cartMessage, setCartMessage] = useState('');
  const [cartError, setCartError] = useState('');

  const addRecommendation = () => {
    setCartMessage('');
    setCartError('');
    try {
      addToCart(product, recommendation.estimatedQuantity);
      setCartMessage(`${recommendation.estimatedQuantity.toLocaleString('en-IN')} units added.`);
    } catch (error) {
      setCartError(error.message);
    }
  };

  return (
    <article className="assistant-recommendation">
      <div className="assistant-recommendation-visual">
        <ProductVisual product={product} />
      </div>
      <div className="assistant-recommendation-body">
        <span className="assistant-recommendation-category">{product.category}{product.isDemoData ? ' · demo listing' : ''}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="assistant-product-facts">
          <span>{currency.format(product.price)} / unit{product.isDemoData ? ' · illustrative' : ''}</span>
          <span>MOQ {product.minimumOrderQuantity.toLocaleString('en-IN')}</span>
          <strong>Estimate: {currency.format(recommendation.estimatedCost)}</strong>
        </div>
        <div className="assistant-rationale"><strong>Why it may fit</strong><p>{recommendation.reason}</p></div>
        <div className="assistant-rationale assistant-caution"><strong>What to verify</strong><p>{recommendation.cautions}</p><small>{recommendation.availabilityNote}</small></div>
        <div className="assistant-recommendation-actions">
          <Link to={`/products/${encodeURIComponent(product.slug)}`}>Product details <ArrowRight size={13} /></Link>
          <button type="button" onClick={addRecommendation}>Add to cart</button>
        </div>
        {(cartMessage || cartError) && (
          <p className={cartError ? 'assistant-inline-error' : 'assistant-inline-success'} role={cartError ? 'alert' : 'status'}>
            {cartError || cartMessage}
          </p>
        )}
      </div>
    </article>
  );
}

function PackagingAssistantPage() {
  const [form, setForm] = useState(initialForm);
  const [messages, setMessages] = useState([{
    role: 'assistant',
    text: 'Tell me what food you serve, your business type, order quantity, and per-unit budget. I’ll compare only active EcoPack catalogue listings.',
  }]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const updateField = (event) => {
    setError('');
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    const userMessage = [
      `Food: ${form.foodType.trim()}.`,
      `Business: ${form.businessType}.`,
      `Quantity: ${Number(form.quantity).toLocaleString('en-IN')} units.`,
      `Budget: ${currency.format(Number(form.budgetPerUnit))} per unit.`,
      form.packagingPreferences.trim() ? `Preferences: ${form.packagingPreferences.trim()}` : '',
    ].filter(Boolean).join(' ');
    const nextMessages = [...messages, { role: 'user', text: userMessage }];
    setMessages(nextMessages);

    try {
      const response = await fetchPackagingRecommendations({
        foodType: form.foodType,
        businessType: form.businessType,
        quantity: Number(form.quantity),
        budgetPerUnit: Number(form.budgetPerUnit),
        packagingPreferences: form.packagingPreferences,
        conversation: messages.slice(-8).map(({ role, text }) => ({
          role,
          content: text,
        })),
      });
      setMessages((current) => [...current, {
        role: 'assistant',
        text: response.data.summary,
        recommendations: response.data.recommendations,
        verificationNotice: response.data.verificationNotice,
      }]);
      setForm((current) => ({ ...current, packagingPreferences: '' }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The packaging assistant could not respond. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="assistant-page">
      <div className="container">
        <div className="account-breadcrumb"><Link to="/">Home</Link><span>/</span><span>AI packaging assistant</span></div>
        <div className="assistant-page-heading">
          <span className="eyebrow"><span className="eyebrow-line" /> Catalogue-grounded guidance</span>
          <h1>Find packaging that fits your menu.</h1>
          <p>Share your food and buying requirements. Recommendations are grounded in active EcoPack catalogue products.</p>
        </div>
        <div className="assistant-layout">
          <section className="assistant-chat-panel" aria-label="Packaging assistant conversation">
            <header className="assistant-chat-header">
              <span><Bot size={19} /></span>
              <div><strong>EcoPack assistant</strong><small>Product data is retrieved from the live catalogue</small></div>
              <Sparkles size={17} />
            </header>
            <div className="assistant-chat-history" aria-live="polite">
              {messages.map((message, index) => (
                <article className={`assistant-message assistant-message-${message.role}`} key={`${message.role}-${index}`}>
                  <p>{message.text}</p>
                  {message.recommendations?.length > 0 && (
                    <div className="assistant-recommendations">
                      {message.recommendations.map((recommendation) => (
                        <RecommendationCard key={recommendation.product._id} recommendation={recommendation} />
                      ))}
                    </div>
                  )}
                  {message.role === 'assistant' && message.verificationNotice && (
                    <div className="assistant-verification-notice"><ShieldAlert size={14} />{message.verificationNotice}</div>
                  )}
                  {message.role === 'assistant' && message.recommendations?.length === 0 && (
                    <div className="assistant-no-results"><CircleHelp size={15} />No active catalogue products matched this request.</div>
                  )}
                </article>
              ))}
              {loading && (
                <div className="assistant-loading" role="status"><LoaderCircle size={16} /> Checking catalogue matches…</div>
              )}
            </div>
            {error && <div className="account-error assistant-error" role="alert"><ShieldAlert size={16} /><span>{error}</span></div>}
            <form className="assistant-requirement-form" onSubmit={handleSubmit}>
              <div className="assistant-field-grid">
                <label className="checkout-field">
                  <span>Food type <i>*</i></span>
                  <input name="foodType" value={form.foodType} onChange={updateField} required maxLength={120} placeholder="e.g. hot rice meals" />
                </label>
                <label className="checkout-field">
                  <span>Business type <i>*</i></span>
                  <select name="businessType" value={form.businessType} onChange={updateField} required>
                    <option value="">Select type</option>
                    {BUSINESS_TYPES.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </label>
                <label className="checkout-field">
                  <span>Quantity <i>*</i></span>
                  <input name="quantity" type="number" min="1" max="1000000" step="1" value={form.quantity} onChange={updateField} required />
                </label>
                <label className="checkout-field">
                  <span>Budget per unit (₹) <i>*</i></span>
                  <input name="budgetPerUnit" type="number" min="0" max="1000000" step="0.01" value={form.budgetPerUnit} onChange={updateField} required />
                </label>
                <label className="checkout-field assistant-preferences">
                  <span>Packaging preferences <small>(optional)</small></span>
                  <textarea name="packagingPreferences" rows="3" maxLength={500} value={form.packagingPreferences} onChange={updateField} placeholder="Grease resistance, portion size, stacking, or other needs" />
                </label>
              </div>
              <div className="assistant-form-actions">
                <span>Prices and stock may be illustrative. No food-safety certification is implied.</span>
                <button className="button button-primary" type="submit" disabled={loading}>
                  {loading ? 'Thinking…' : 'Get recommendations'} {!loading && <ArrowRight size={15} />}
                </button>
              </div>
            </form>
          </section>
          <aside className="assistant-side-note">
            <span><ShieldAlert size={18} /></span>
            <h2>Supplier verification still matters</h2>
            <p>The assistant can compare catalogue descriptions, not certify packaging. Confirm food-contact documents, grease and moisture performance, heat limits, and physical samples with the supplier before use.</p>
            <Link to="/products">Browse the full catalogue <ArrowRight size={14} /></Link>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default PackagingAssistantPage;
