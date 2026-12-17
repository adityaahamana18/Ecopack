import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Minus,
  PackageOpen,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import ProductVisual from '../../components/product/ProductVisual.jsx';
import { useCart } from '../../context/CartContext.jsx';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function CartLine({ item, onQuantityChange, onRemove }) {
  const { product, quantity } = item;
  const [quantityInput, setQuantityInput] = useState(String(quantity));
  const [error, setError] = useState('');

  useEffect(() => {
    setQuantityInput(String(quantity));
  }, [quantity]);

  const updateQuantity = (nextQuantity) => {
    setError('');
    try {
      onQuantityChange(product._id, nextQuantity);
    } catch (quantityError) {
      setError(quantityError.message);
      setQuantityInput(String(quantity));
    }
  };

  return (
    <article className="cart-line">
      <Link to={`/products/${encodeURIComponent(product.slug)}`} className="cart-line-visual-link">
        <ProductVisual product={product} className="cart-line-visual" />
      </Link>
      <div className="cart-line-main">
        <div className="cart-line-heading">
          <div>
            <span className="cart-line-category">{product.category}</span>
            <Link to={`/products/${encodeURIComponent(product.slug)}`} className="cart-line-name">{product.name}</Link>
          </div>
          <button
            type="button"
            className="cart-remove-button"
            aria-label={`Remove ${product.name} from cart`}
            onClick={() => onRemove(product._id)}
          >
            <Trash2 size={15} />
          </button>
        </div>

        <p className="cart-line-material">{product.material}</p>

        <div className="cart-line-bottom">
          <div>
            <span className="cart-unit-price">{currency.format(product.price)} <small>/ unit</small></span>
            {product.isDemoData && <span className="cart-price-note">Illustrative price</span>}
          </div>
          <div className="cart-line-controls">
            <div className="quantity-control cart-quantity-control">
              <button
                type="button"
                aria-label={`Decrease ${product.name} quantity`}
                disabled={quantity <= product.minimumOrderQuantity}
                onClick={() => updateQuantity(quantity - 1)}
              >
                <Minus size={13} />
              </button>
              <input
                type="number"
                min={product.minimumOrderQuantity}
                value={quantityInput}
                aria-label={`${product.name} quantity`}
                onChange={(event) => {
                  const value = event.target.value;
                  setQuantityInput(value);
                  if (/^\d+$/.test(value) && Number(value) >= product.minimumOrderQuantity) {
                    updateQuantity(Number(value));
                  }
                }}
                onBlur={() => setQuantityInput(String(quantity))}
              />
              <button
                type="button"
                aria-label={`Increase ${product.name} quantity`}
                onClick={() => updateQuantity(quantity + 1)}
              >
                <Plus size={13} />
              </button>
            </div>
            <span className="cart-line-total">{currency.format(product.price * quantity)}</span>
          </div>
        </div>
        <span className="cart-minimum-note">Minimum order: {product.minimumOrderQuantity.toLocaleString('en-IN')} units</span>
        {error && <span className="cart-line-error" role="alert">{error}</span>}
      </div>
    </article>
  );
}

function CartPage() {
  const navigate = useNavigate();
  const {
    items,
    unitCount,
    subtotal,
    storageError,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  return (
    <div className="commerce-page cart-page">
      <div className="container">
        <div className="commerce-breadcrumb"><Link to="/">Home</Link><span>/</span><span>Your cart</span></div>
        <div className="commerce-heading-row">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> Your selection</span>
            <h1>Your cart</h1>
            <p>{items.length} {items.length === 1 ? 'product' : 'products'} · {unitCount.toLocaleString('en-IN')} units</p>
          </div>
          {items.length > 0 && (
            <button type="button" className="clear-cart-button" onClick={clearCart}>
              <Trash2 size={14} /> Clear cart
            </button>
          )}
        </div>

        {storageError && (
          <div className="commerce-alert" role="alert">
            <ShieldAlert size={16} /><span>{storageError}</span>
          </div>
        )}

        {items.length === 0 ? (
          <div className="cart-empty-state">
            <span><PackageOpen size={29} /></span>
            <h2>Your cart is ready for its first item</h2>
            <p>Browse the catalogue and add packaging formats that fit your business.</p>
            <Link className="button button-primary" to="/products">Browse packaging <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <div className="cart-layout">
            <section className="cart-lines" aria-label="Items in your cart">
              {items.map((item) => (
                <CartLine
                  item={item}
                  key={item.product._id}
                  onQuantityChange={updateQuantity}
                  onRemove={removeFromCart}
                />
              ))}
              <Link className="continue-shopping" to="/products"><ArrowRight size={14} /> Continue browsing</Link>
            </section>

            <aside className="cart-summary">
              <h2>Order summary</h2>
              <div className="cart-summary-row"><span>Items subtotal</span><strong>{currency.format(subtotal)}</strong></div>
              <div className="cart-summary-row cart-summary-muted"><span>Delivery & applicable charges</span><span>To be confirmed</span></div>
              <div className="cart-summary-total"><span>Estimated product total</span><strong>{currency.format(subtotal)}</strong></div>
              <p className="cart-summary-disclaimer">No payment is collected here. Final price, delivery, and availability are confirmed with the supplier.</p>
              <Link className="button button-primary checkout-button" to="/checkout">
                Continue to checkout <ArrowRight size={16} />
              </Link>
              <button
                type="button"
                className="button button-outline checkout-button cart-quote-button"
                onClick={() => navigate('/quotations/new', { state: { items } })}
              >
                Request a quotation
              </button>
              <div className="cart-summary-footnote"><ShieldAlert size={14} /> Demonstration prices and stock are illustrative.</div>
            </aside>
          </div>
        )}

        <div className="cart-footer-link">
          <Link to="/products">Explore all packaging <ArrowUpRight size={14} /></Link>
        </div>
      </div>
    </div>
  );
}

export default CartPage;
