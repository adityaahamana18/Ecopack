import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownWideNarrow,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  PackageSearch,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/product/ProductCard.jsx';
import { fetchProductCategories, fetchProducts } from '../../services/productService.js';

const PAGE_SIZE = 9;

function ErrorNotice({ message, onRetry }) {
  return (
    <div className="catalog-notice catalog-error" role="alert">
      <AlertCircle size={23} />
      <div>
        <h2>We couldn’t load the catalogue</h2>
        <p>{message}</p>
        <button className="catalog-retry-button" type="button" onClick={onRetry}>
          <RotateCcw size={14} /> Try again
        </button>
      </div>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="catalog-product-card skeleton-card" aria-hidden="true">
      <div className="skeleton-visual" />
      <div className="skeleton-content">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

function ProductCataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKey = searchParams.toString();
  const query = useMemo(() => new URLSearchParams(queryKey), [queryKey]);
  const [searchText, setSearchText] = useState(query.get('q') || '');
  const [minimumPrice, setMinimumPrice] = useState(query.get('minPrice') || '');
  const [maximumPrice, setMaximumPrice] = useState(query.get('maxPrice') || '');
  const [filterError, setFilterError] = useState('');
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState('');
  const [categoryRetry, setCategoryRetry] = useState(0);
  const [catalogue, setCatalogue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchText(query.get('q') || '');
    setMinimumPrice(query.get('minPrice') || '');
    setMaximumPrice(query.get('maxPrice') || '');
  }, [query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const currentSearch = query.get('q') || '';
      const nextSearch = searchText.trim();
      if (currentSearch === nextSearch) return;

      const next = new URLSearchParams(query);
      if (nextSearch) next.set('q', nextSearch);
      else next.delete('q');
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [searchText, query, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    setCategoryError('');

    fetchProductCategories({ signal: controller.signal })
      .then((response) => setCategories(response.data))
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') {
          setCategoryError('Categories are temporarily unavailable.');
        }
      });

    return () => controller.abort();
  }, [categoryRetry]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const params = Object.fromEntries(query.entries());
    params.limit = PAGE_SIZE;
    fetchProducts(params, { signal: controller.signal })
      .then((response) => setCatalogue(response))
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') {
          setError(requestError.response?.data?.message || 'Check your connection and try again.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [queryKey, retry]);

  const updateQuery = (updates, resetPage = true) => {
    const next = new URLSearchParams(query);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) next.delete(key);
      else next.set(key, String(value));
    });
    if (resetPage && !Object.hasOwn(updates, 'page')) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const applyPriceFilter = (event) => {
    event.preventDefault();
    setFilterError('');

    const min = minimumPrice.trim();
    const max = maximumPrice.trim();
    if ((min && (!Number.isFinite(Number(min)) || Number(min) < 0))
      || (max && (!Number.isFinite(Number(max)) || Number(max) < 0))) {
      setFilterError('Enter valid non-negative prices.');
      return;
    }
    if (min && max && Number(min) > Number(max)) {
      setFilterError('The minimum price must be less than the maximum.');
      return;
    }

    updateQuery({ minPrice: min, maxPrice: max });
  };

  const clearFilters = () => {
    setFilterError('');
    setSearchText('');
    setMinimumPrice('');
    setMaximumPrice('');
    setSearchParams({}, { replace: true });
  };

  const currentPage = Number(query.get('page')) || 1;
  const totalPages = catalogue?.pagination.totalPages || 0;
  const totalProducts = catalogue?.pagination.total || 0;

  return (
    <div className="catalog-page">
      <div className="catalog-page-heading">
        <div className="container">
          <div className="catalog-breadcrumb"><Link to="/">Home</Link><span>/</span><span>Packaging catalogue</span></div>
          <div className="catalog-heading-row">
            <div>
              <span className="eyebrow"><span className="eyebrow-line" /> Sourced for food businesses</span>
              <h1>Packaging catalogue</h1>
              <p>Explore paper-based formats by category, material, and order needs.</p>
            </div>
            <div className="catalog-heading-note">
              <PackageSearch size={20} />
              <span>Supplier details and specifications are confirmed before ordering.</span>
            </div>
          </div>
          <div className="catalog-search-row">
            <label className="catalog-search">
              <Search size={18} />
              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search packaging, materials, or food types"
                aria-label="Search products"
              />
              {searchText && (
                <button type="button" aria-label="Clear search" onClick={() => setSearchText('')}>
                  <X size={15} />
                </button>
              )}
            </label>
            <button
              className={`catalog-mobile-filter${filtersOpen ? ' active' : ''}`}
              type="button"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((open) => !open)}
            >
              <SlidersHorizontal size={16} /> Filters
            </button>
          </div>
        </div>
      </div>

      <div className="container catalog-layout">
        <aside className={`catalog-filters${filtersOpen ? ' is-open' : ''}`} aria-label="Product filters">
          <div className="filter-heading">
            <h2>Filters</h2>
            <button type="button" onClick={clearFilters}>Clear all</button>
          </div>

          <fieldset className="filter-group">
            <legend>Category</legend>
            <label className="filter-radio">
              <input
                type="radio"
                name="category"
                checked={!query.get('category')}
                onChange={() => updateQuery({ category: '' })}
              />
              <span>All packaging</span>
            </label>
            {categoryError ? (
              <div className="filter-load-error">
                <span>{categoryError}</span>
                <button type="button" onClick={() => setCategoryRetry((count) => count + 1)}>Retry</button>
              </div>
            ) : categories.map((category) => (
              <label className="filter-radio" key={category}>
                <input
                  type="radio"
                  name="category"
                  value={category}
                  checked={query.get('category') === category}
                  onChange={() => updateQuery({ category })}
                />
                <span>{category}</span>
              </label>
            ))}
          </fieldset>

          <form className="filter-group price-filter" onSubmit={applyPriceFilter}>
            <label className="filter-legend" htmlFor="minimum-price">Price range <span>(₹ per unit)</span></label>
            <div className="price-inputs">
              <label>
                <span>Min</span>
                <input
                  id="minimum-price"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={minimumPrice}
                  onChange={(event) => setMinimumPrice(event.target.value)}
                  placeholder="0"
                />
              </label>
              <span className="price-separator">—</span>
              <label>
                <span>Max</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={maximumPrice}
                  onChange={(event) => setMaximumPrice(event.target.value)}
                  placeholder="Any"
                />
              </label>
            </div>
            {filterError && <p className="filter-error" role="alert">{filterError}</p>}
            <button className="apply-price-button" type="submit">Apply price</button>
          </form>

          <div className="filter-trust-note">
            <AlertCircle size={15} />
            <span>Demo prices and stock are illustrative until supplier verification.</span>
          </div>
        </aside>

        <section className="catalog-results" aria-label="Product results" aria-busy={loading}>
          <div className="catalog-results-toolbar">
            <p>{loading ? 'Loading products…' : `${totalProducts} ${totalProducts === 1 ? 'product' : 'products'}`}</p>
            <label className="catalog-sort">
              <ArrowDownWideNarrow size={15} />
              <span>Sort by</span>
              <select
                value={query.get('sort') || 'newest'}
                onChange={(event) => updateQuery({ sort: event.target.value })}
                aria-label="Sort products"
              >
                <option value="newest">Recently added</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            </label>
          </div>

          {error ? (
            <ErrorNotice message={error} onRetry={() => setRetry((count) => count + 1)} />
          ) : loading ? (
            <div className="catalog-product-grid">
              {Array.from({ length: 6 }, (_, index) => <ProductSkeleton key={index} />)}
            </div>
          ) : totalProducts === 0 ? (
            <div className="catalog-empty">
              <span><PackageSearch size={28} /></span>
              <h2>{query.size ? 'No matching products' : 'The catalogue is being prepared'}</h2>
              <p>{query.size
                ? 'Try another search or clear some filters.'
                : 'No active listings are available yet. Check back after supplier details are confirmed.'}</p>
              {query.size && <button className="button button-outline" type="button" onClick={clearFilters}>Clear filters</button>}
            </div>
          ) : (
            <>
              {catalogue.data.some((product) => product.isDemoData) && (
                <div className="catalog-demo-notice">
                  <AlertCircle size={16} />
                  <span>Demo listings may show illustrative prices, stock, and specifications. Confirm all supplier details before ordering.</span>
                </div>
              )}
              <div className="catalog-product-grid">
                {catalogue.data.map((product) => <ProductCard key={product._id} product={product} />)}
              </div>
              {totalPages > 1 && (
                <nav className="catalog-pagination" aria-label="Product pages">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => updateQuery({ page: currentPage - 1 }, false)}
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <span>Page <strong>{currentPage}</strong> of {totalPages}</span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => updateQuery({ page: currentPage + 1 }, false)}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default ProductCataloguePage;
