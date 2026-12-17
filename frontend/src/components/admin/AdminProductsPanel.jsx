import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, RefreshCw, ShieldAlert, ToggleRight, Trash2 } from 'lucide-react';
import {
  createAdminProduct,
  deactivateAdminProduct,
  fetchAdminCategories,
  fetchAdminProducts,
  updateAdminProduct,
} from '../../services/adminService.js';

const CATEGORIES = [
  'Food Boxes',
  'Cups & Containers',
  'Bowls',
  'Paper Bags',
  'Wrapping Paper',
  'Trays',
];

const emptyForm = {
  name: '',
  slug: '',
  description: '',
  category: CATEGORIES[0],
  price: '',
  minimumOrderQuantity: '100',
  availableStock: '0',
  material: '',
  dimensions: '',
  foodSuitability: '',
  features: '',
  image: '',
  isActive: true,
  isDemoData: true,
};

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function splitLines(value) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function AdminProductsPanel() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);

  const loadData = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        fetchAdminProducts({ page: 1, limit: 100 }, { signal }),
        fetchAdminCategories({ signal }),
      ]);
      setProducts(productResponse.data);
      setCategories(categoryResponse.data);
    } catch (requestError) {
      if (requestError.name !== 'CanceledError') {
        setError(requestError.response?.data?.message || 'Product management data could not be loaded.');
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData, retry]);

  const startCreate = () => {
    setError('');
    setNotice('');
    setForm(emptyForm);
    setEditingId('');
    setShowForm(true);
  };

  const startEdit = (product) => {
    setError('');
    setNotice('');
    setEditingId(String(product._id));
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      price: String(product.price),
      minimumOrderQuantity: String(product.minimumOrderQuantity),
      availableStock: String(product.availableStock),
      material: product.material,
      dimensions: product.dimensions,
      foodSuitability: product.foodSuitability.join('\n'),
      features: product.features.join('\n'),
      image: product.image || '',
      isActive: product.isActive,
      isDemoData: product.isDemoData,
    });
    setShowForm(true);
  };

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    const payload = {
      ...form,
      price: Number(form.price),
      minimumOrderQuantity: Number(form.minimumOrderQuantity),
      availableStock: Number(form.availableStock),
      foodSuitability: splitLines(form.foodSuitability),
      features: splitLines(form.features),
    };
    try {
      if (editingId) {
        await updateAdminProduct(editingId, payload);
        setNotice('Product listing updated.');
      } else {
        await createAdminProduct(payload);
        setNotice('Product listing created.');
      }
      setShowForm(false);
      await loadData(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Product changes could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deactivateProduct = async (product) => {
    if (!window.confirm(`Deactivate ${product.name}? Existing order records will remain.`)) return;
    setError('');
    setNotice('');
    try {
      await deactivateAdminProduct(String(product._id));
      setProducts((current) => current.map((item) => (
        item._id === product._id ? { ...item, isActive: false } : item
      )));
      setNotice('Product deactivated; existing records were preserved.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Product could not be deactivated.');
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div><h2>Products & categories</h2><p>Maintain active listings and assign products to supported categories.</p></div>
        <button className="button button-primary admin-action-button" type="button" onClick={startCreate}><Plus size={15} /> Add product</button>
      </div>
      {(error || notice) && <div className={error ? 'admin-panel-error' : 'admin-panel-notice'} role={error ? 'alert' : 'status'}>{error ? <ShieldAlert size={16} /> : <ToggleRight size={16} />}{error || notice}</div>}

      {showForm && (
        <form className="admin-product-form admin-card" onSubmit={handleSubmit}>
          <div className="admin-card-heading"><div><h2>{editingId ? 'Edit product listing' : 'Add product listing'}</h2><p>Use verified supplier information where available; otherwise keep the demo flag on.</p></div><button type="button" className="admin-plain-button" onClick={() => setShowForm(false)}>Close</button></div>
          <div className="admin-form-grid">
            <label className="checkout-field"><span>Product name *</span><input name="name" value={form.name} onChange={updateField} required minLength={2} maxLength={120} /></label>
            <label className="checkout-field"><span>URL slug *</span><input name="slug" value={form.slug} onChange={updateField} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} placeholder="kraft-meal-box-medium" /></label>
            <label className="checkout-field admin-field-wide"><span>Description *</span><textarea name="description" rows="3" value={form.description} onChange={updateField} required minLength={5} maxLength={2000} /></label>
            <label className="checkout-field"><span>Category *</span><select name="category" value={form.category} onChange={updateField}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
            <label className="checkout-field"><span>Price per unit (₹) *</span><input name="price" type="number" min="0" max="1000000" step="0.01" value={form.price} onChange={updateField} required /></label>
            <label className="checkout-field"><span>Minimum order quantity *</span><input name="minimumOrderQuantity" type="number" min="1" max="1000000" step="1" value={form.minimumOrderQuantity} onChange={updateField} required /></label>
            <label className="checkout-field"><span>Available stock *</span><input name="availableStock" type="number" min="0" max="1000000" step="1" value={form.availableStock} onChange={updateField} required /></label>
            <label className="checkout-field"><span>Material *</span><input name="material" value={form.material} onChange={updateField} required maxLength={160} /></label>
            <label className="checkout-field"><span>Dimensions / capacity *</span><input name="dimensions" value={form.dimensions} onChange={updateField} required maxLength={120} /></label>
            <label className="checkout-field admin-field-wide"><span>Food suitability notes * <small>one note per line; avoid unverified claims</small></span><textarea name="foodSuitability" rows="3" value={form.foodSuitability} onChange={updateField} required maxLength={2000} /></label>
            <label className="checkout-field admin-field-wide"><span>Features <small>one feature per line</small></span><textarea name="features" rows="2" value={form.features} onChange={updateField} maxLength={2000} /></label>
            <label className="checkout-field admin-field-wide"><span>Image URL <small>HTTPS URL or local path</small></span><input name="image" type="text" value={form.image} onChange={updateField} maxLength={2048} /></label>
            <label className="admin-checkbox"><input name="isActive" type="checkbox" checked={form.isActive} onChange={updateField} /> Listing active</label>
            <label className="admin-checkbox"><input name="isDemoData" type="checkbox" checked={form.isDemoData} onChange={updateField} /> Demonstration / supplier details unverified <small>Uncheck only after listing details have been verified with the supplier.</small></label>
          </div>
          <div className="admin-form-actions"><button className="button button-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save listing' : 'Create listing'}</button></div>
        </form>
      )}

      <section className="admin-category-summary admin-card">
        <div className="admin-card-heading"><div><h2>Supported categories</h2><p>Assign a category in the product editor; category options are controlled by the product schema.</p></div></div>
        <div className="admin-category-chips">{categories.map((category) => <span key={category.name}>{category.name}<strong>{category.productCount}</strong></span>)}</div>
      </section>

      <div className="admin-table-card admin-card">
        {loading ? <div className="admin-panel-state" role="status">Loading products…</div> : error && products.length === 0 ? (
          <div className="admin-panel-state"><button className="admin-retry-button" type="button" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={14} /> Retry</button></div>
        ) : products.length === 0 ? <div className="admin-panel-state">No product records yet.</div> : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>MOQ</th><th>Stock</th><th>Listing</th><th>Actions</th></tr></thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id}>
                    <td><strong>{product.name}</strong><small>{product.slug}{product.isDemoData ? ' · demo' : ''}</small></td>
                    <td>{product.category}</td>
                    <td>{currency.format(product.price)}</td>
                    <td>{product.minimumOrderQuantity.toLocaleString('en-IN')}</td>
                    <td>{product.isDemoData ? 'Unverified' : product.availableStock.toLocaleString('en-IN')}</td>
                    <td><span className={`admin-listing-state${product.isActive ? ' is-active' : ''}`}>{product.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td><div className="admin-row-actions"><button type="button" aria-label={`Edit ${product.name}`} onClick={() => startEdit(product)}><Edit3 size={14} /></button>{product.isActive && <button type="button" aria-label={`Deactivate ${product.name}`} onClick={() => deactivateProduct(product)}><Trash2 size={14} /></button>}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminProductsPanel;
