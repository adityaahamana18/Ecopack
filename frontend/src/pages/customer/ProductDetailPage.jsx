import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CircleHelp,
  Minus,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductVisual from '../../components/product/ProductVisual.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { fetchProduct } from '../../services/productService.js';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, storageError } = useCart();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [quantityInput, setQuantityInput] = useState('1');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [cartFeedback, setCartFeedback] = useState('');
  const [cartError, setCartError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setProduct(null);
    setError('');
    setNotFound(false);
    setCartFeedback('');
    setCartError('');

    fetchProduct(slug, { signal: controller.signal })
      .then((response) => {
        setProduct(response.data);
        setQuantity(response.data.minimumOrderQuantity);
        setQuantityInput(String(response.data.minimumOrderQuantity));
      })
      .catch((requestError) => {
        if (requestError.name === 'CanceledError') return;
        if (requestError.response?.status === 404) {
          setNotFound(true);
        } else {
          setError(requestError.response?.data?.message || 'Check your connection and try again.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [slug]);

  if (loading) {
    return (
      <div className="product-detail-page">
        <div className="container detail-loading" role="status">
          <span className="catalog-spinner"><span /></span>
          <p>Loading product details…</p>
        </div>
      </div>
    );
  }

  if (error || notFound || !product) {
    return (
      <div className="product-detail-page">
        <div className="container detail-state">
          <span className="detail-state-icon"><CircleHelp size={25} /></span>
          <h1>{notFound ? 'Product not found' : 'Product details unavailable'}</h1>
          <p>{notFound ? 'This product may no longer be listed.' : error || 'This product could not be loaded.'}</p>
          <Link className="button button-primary" to="/products"><ArrowLeft size={16} /> Back to catalogue</Link>
        </div>
      </div>
    );
  }

  const subtotalEstimate = product.price * quantity;
  const adjustQuantity = (delta) => {
    const next = Math.max(product.minimumOrderQuantity, quantity + delta);
    setQuantity(next);
    setQuantityInput(String(next));
  };
  const handleAddToCart = () => {
    setCartFeedback('');
    setCartError('');
    try {
      addToCart(product, quantity);
      setCartFeedback(`${quantity.toLocaleString('en-IN')} units added to your cart.`);
    } catch (addError) {
      setCartError(addError.message);
    }
  };
  const handleRequestQuote = () => {
    navigate('/quotations/new', {
      state: { items: [{ product, quantity }] },
    });
  };

  return (
    <div className="product-detail-page">
      <div className="container">
        <div className="detail-breadcrumb">
          <Link to="/">Home</Link><span>/</span>
          <Link to="/products">Packaging catalogue</Link><span>/</span>
          <span>{product.name}</span>
        </div>

        {product.isDemoData && (
          <div className="detail-demo-banner" role="note">
            <ShieldAlert size={18} />
            <div>
              <strong>Demonstration listing</strong>
              <span>Price, stock, specifications, and supplier availability are illustrative and require confirmation.</span>
            </div>
          </div>
        )}

        <div className="product-detail-grid">
          <div className="detail-gallery">
            <ProductVisual product={product} className="detail-product-visual" />
            <p className="detail-image-caption">Product imagery is illustrative unless a supplier image is provided.</p>
          </div>

          <div className="detail-product-info">
            <span className="detail-category">{product.category}</span>
            <h1>{product.name}</h1>
            <p className="detail-description">{product.description}</p>

            <div className="detail-price-row">
              <div>
                <strong>{currency.format(product.price)}</strong>
                <span>per unit{product.isDemoData ? ' · illustrative' : ''}</span>
              </div>
              <span className="detail-moq">Minimum order<br /><strong>{product.minimumOrderQuantity.toLocaleString('en-IN')} units</strong></span>
            </div>

            <div className="detail-availability">
              <span className="availability-dot" />
              <span>{product.isDemoData
                ? 'Stock and availability pending supplier confirmation'
                : product.availableStock > 0
                  ? 'Availability to be confirmed with supplier'
                  : 'Currently unavailable'}</span>
            </div>

            <div className="detail-quantity">
              <label htmlFor="product-quantity">Quantity</label>
              <div className="quantity-control">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= product.minimumOrderQuantity}
                  onClick={() => adjustQuantity(-1)}
                >
                  <Minus size={15} />
                </button>
                <input
                  id="product-quantity"
                  type="number"
                  min={product.minimumOrderQuantity}
                  value={quantityInput}
                  onChange={(event) => {
                    const nextInput = event.target.value;
                    setQuantityInput(nextInput);
                    if (/^\d+$/.test(nextInput) && Number(nextInput) >= product.minimumOrderQuantity) {
                      setQuantity(Number(nextInput));
                    }
                  }}
                  onBlur={() => setQuantityInput(String(quantity))}
                  aria-describedby="quantity-guidance"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => adjustQuantity(1)}
                >
                  <Plus size={15} />
                </button>
              </div>
              <span id="quantity-guidance">Minimum {product.minimumOrderQuantity.toLocaleString('en-IN')} units</span>
            </div>

            <div className="detail-estimate">
              <span>Estimated product subtotal</span>
              <strong>{currency.format(subtotalEstimate)}</strong>
              <small>Illustrative estimate only; excludes delivery and final supplier terms.</small>
            </div>

            <div className="detail-actions">
              <button className="button button-primary" type="button" onClick={handleAddToCart}>
                Add to cart
              </button>
              <button className="button button-outline" type="button" onClick={handleRequestQuote}>
                Request a quote
              </button>
            </div>
            {cartError && <p className="detail-action-error" role="alert">{cartError}</p>}
            {cartFeedback && (
              <div className="detail-cart-feedback" role="status">
                <span>{cartFeedback}</span>
                <Link to="/cart">View cart <ArrowRight size={13} /></Link>
              </div>
            )}
            {storageError && <p className="detail-action-error" role="alert">{storageError}</p>}
            <p className="detail-actions-note">Order and quote requests require a customer account. Supplier availability and final terms must be confirmed.</p>
          </div>
        </div>

        <section className="product-specification-section">
          <div className="specification-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow-line" /> Product information</span>
              <h2>Specifications & suitability</h2>
            </div>
            <div className="specification-disclaimer"><BadgeCheck size={17} /> Verify product documentation before use</div>
          </div>

          <div className="specification-layout">
            <dl className="specification-list">
              <div><dt>Category</dt><dd>{product.category}</dd></div>
              <div><dt>Material</dt><dd>{product.material}</dd></div>
              <div><dt>Dimensions / capacity</dt><dd>{product.dimensions}</dd></div>
              <div><dt>Minimum order quantity</dt><dd>{product.minimumOrderQuantity.toLocaleString('en-IN')} units</dd></div>
              <div><dt>Availability</dt><dd>{product.isDemoData ? 'Demonstration stock — unverified' : 'Confirm with supplier'}</dd></div>
            </dl>

            <div className="food-suitability">
              <h3>Food suitability notes</h3>
              <ul>
                {product.foodSuitability.map((note) => <li key={note}>{note}</li>)}
              </ul>
              {product.features?.length > 0 && (
                <>
                  <h3 className="detail-features-heading">Product features</h3>
                  <ul>{product.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
                </>
              )}
              <p className="food-safety-note">
                <ShieldAlert size={16} />
                These notes are not a food-safety certification. Confirm food-contact documentation, temperature and moisture limits, and physical performance with the supplier.
              </p>
            </div>
          </div>
        </section>

        <div className="detail-back-row">
          <Link to="/products"><ArrowLeft size={15} /> Back to packaging catalogue</Link>
        </div>
      </div>
    </div>
  );
}

export default ProductDetailPage;
