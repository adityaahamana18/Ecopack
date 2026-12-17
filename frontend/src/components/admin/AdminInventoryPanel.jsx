import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Check, RefreshCw, ShieldAlert } from 'lucide-react';
import { fetchAdminInventory, updateAdminInventory } from '../../services/adminService.js';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function AdminInventoryPanel() {
  const [products, setProducts] = useState([]);
  const [threshold, setThreshold] = useState(100);
  const [thresholdDraft, setThresholdDraft] = useState('100');
  const [stockEdits, setStockEdits] = useState({});
  const [priceEdits, setPriceEdits] = useState({});
  const [lowStockCount, setLowStockCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);

  const loadInventory = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchAdminInventory({ lowStockThreshold: threshold }, { signal });
      setProducts(response.data);
      setLowStockCount(response.lowStockCount);
      setStockEdits(Object.fromEntries(response.data.map((product) => [product._id, String(product.availableStock)])));
      setPriceEdits(Object.fromEntries(response.data.map((product) => [product._id, String(product.price)])));
    } catch (requestError) {
      if (requestError.name !== 'CanceledError') {
        setError(requestError.response?.data?.message || 'Inventory could not be loaded.');
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [threshold]);

  useEffect(() => {
    const controller = new AbortController();
    loadInventory(controller.signal);
    return () => controller.abort();
  }, [loadInventory, retry]);

  const saveChanges = async (product) => {
    const rawStock = stockEdits[product._id];
    const rawPrice = priceEdits[product._id];
    const stock = Number(rawStock);
    const price = Number(rawPrice);
    if (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000) {
      setError('Stock must be a whole number between 0 and 1,000,000.');
      return;
    }
    if (!Number.isFinite(price) || price < 0 || price > 1000000) {
      setError('Unit price must be between ₹0 and ₹1,000,000.');
      return;
    }
    setError('');
    setNotice('');
    setSavingId(product._id);
    try {
      const response = await updateAdminInventory(product._id, {
        availableStock: stock,
        price,
      });
      setProducts((current) => current.map((item) => item._id === product._id
        ? { ...item, ...response.data, lowStock: !response.data.isDemoData && response.data.availableStock <= threshold }
        : item));
      setLowStockCount((count) => {
        const wasLow = !product.isDemoData && product.availableStock <= threshold;
        const isLow = !response.data.isDemoData && response.data.availableStock <= threshold;
        return count + Number(isLow) - Number(wasLow);
      });
      setNotice(`${product.name} inventory and listed price updated.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Inventory changes could not be saved.');
    } finally {
      setSavingId('');
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div><h2>Inventory</h2><p>Stock and prices are catalogue records. Demonstration listings are not verified supplier availability.</p></div>
        <label className="admin-filter-label">Low-stock alert at
          <input type="number" min="0" max="1000000" step="1" value={thresholdDraft} onChange={(event) => setThresholdDraft(event.target.value)} onBlur={() => {
            const value = Number(thresholdDraft);
            if (thresholdDraft !== '' && Number.isSafeInteger(value) && value >= 0 && value <= 1000000) setThreshold(value);
            else setThresholdDraft(String(threshold));
          }} />
        </label>
      </div>
      <div className="admin-inventory-summary">
        <span><AlertTriangle size={17} /> {lowStockCount} verified listing{lowStockCount === 1 ? '' : 's'} at or below threshold</span>
        <small>Demo listings are excluded from low-stock alerts until stock is supplier-verified.</small>
      </div>
      {(error || notice) && <div className={error ? 'admin-panel-error' : 'admin-panel-notice'} role={error ? 'alert' : 'status'}>{error ? <ShieldAlert size={16} /> : <Check size={16} />}{error || notice}</div>}
      <div className="admin-card admin-inventory-table">
        {loading ? <div className="admin-panel-state" role="status">Loading inventory…</div> : error && products.length === 0 ? (
          <div className="admin-panel-state"><button className="admin-retry-button" type="button" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={14} /> Retry</button></div>
        ) : products.length === 0 ? <div className="admin-panel-state">No product records yet.</div> : (
          <div className="admin-table-scroll">
            <table className="admin-table admin-inventory-table-content">
              <thead><tr><th>Product</th><th>Stock record</th><th>Update stock</th><th>Unit price</th><th>Listing status</th><th></th></tr></thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id} className={product.lowStock ? 'is-low-stock' : ''}>
                    <td><strong>{product.name}</strong><small>{product.category} · {product.isDemoData ? 'demo data' : 'supplier-verified record'}</small></td>
                    <td>{product.availableStock.toLocaleString('en-IN')}{product.lowStock && <span className="admin-low-stock-badge">Low</span>}</td>
                    <td><label className="visually-hidden" htmlFor={`stock-${product._id}`}>Available stock for {product.name}</label><input id={`stock-${product._id}`} className="admin-number-input" type="number" min="0" max="1000000" step="1" value={stockEdits[product._id] ?? ''} onChange={(event) => setStockEdits((current) => ({ ...current, [product._id]: event.target.value }))} /></td>
                    <td><label className="visually-hidden" htmlFor={`price-${product._id}`}>Unit price for {product.name}</label><div className="admin-price-input"><span>₹</span><input id={`price-${product._id}`} className="admin-number-input" type="number" min="0" max="1000000" step="0.01" value={priceEdits[product._id] ?? ''} onChange={(event) => setPriceEdits((current) => ({ ...current, [product._id]: event.target.value }))} /></div><small>Current: {currency.format(product.price)}</small></td>
                    <td><span className={`admin-listing-state${product.isActive ? ' is-active' : ''}`}>{product.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td><button className="admin-save-row-button" type="button" disabled={savingId === product._id} onClick={() => saveChanges(product)}>{savingId === product._id ? 'Saving…' : 'Save'}</button></td>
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

export default AdminInventoryPanel;
