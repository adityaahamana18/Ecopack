import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductVisual from './ProductVisual.jsx';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function ProductCard({ product }) {
  return (
    <article className="catalog-product-card">
      <Link
        className="catalog-product-link"
        to={`/products/${encodeURIComponent(product.slug)}`}
        aria-label={`View ${product.name}`}
      >
        <ProductVisual product={product} />
        <div className="catalog-product-content">
          <div className="catalog-product-topline">
            <span className="catalog-product-category">{product.category}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </div>
          <h2>{product.name}</h2>
          <p className="catalog-product-description">{product.description}</p>
          <div className="catalog-product-specs">
            <span>{product.material}</span>
            <span>Minimum order: {product.minimumOrderQuantity.toLocaleString('en-IN')}</span>
          </div>
          <div className="catalog-product-price">
            <span>{currency.format(product.price)} <small>/ unit</small></span>
            {product.isDemoData
              ? <small>Illustrative price</small>
              : <small>{product.availableStock > 0 ? 'Availability to confirm' : 'Currently unavailable'}</small>}
          </div>
        </div>
      </Link>
    </article>
  );
}

export default ProductCard;
