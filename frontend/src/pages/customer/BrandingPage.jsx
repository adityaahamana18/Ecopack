import { useEffect, useState } from 'react';
import { ArrowRight, ImagePlus, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductVisual from '../../components/product/ProductVisual.jsx';
import { createQuotation } from '../../services/quotationService.js';
import { fetchProducts } from '../../services/productService.js';

const initialLogoControls = {
  scale: 1,
  positionX: 52,
  positionY: 45,
};

function BrandingPage() {
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [logo, setLogo] = useState(null);
  const [controls, setControls] = useState(initialLogoControls);
  const [requirements, setRequirements] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quotationNumber, setQuotationNumber] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoadingProducts(true);
    fetchProducts({ page: 1, limit: 50, sort: 'newest' }, { signal: controller.signal })
      .then((response) => {
        setProducts(response.data);
        if (response.data.length > 0) {
          setProductId(String(response.data[0]._id));
          setQuantity(String(response.data[0].minimumOrderQuantity));
        }
      })
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') {
          setError(requestError.response?.data?.message || 'Catalogue products could not be loaded.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingProducts(false);
      });
    return () => controller.abort();
  }, []);

  const selectedProduct = products.find((product) => String(product._id) === productId);

  const changeProduct = (event) => {
    const nextProduct = products.find((product) => String(product._id) === event.target.value);
    setProductId(event.target.value);
    if (nextProduct) setQuantity(String(nextProduct.minimumOrderQuantity));
    setQuotationNumber('');
    setError('');
  };

  const handleLogoUpload = (event) => {
    setError('');
    setQuotationNumber('');
    const file = event.target.files?.[0];
    if (!file) {
      setLogo(null);
      return;
    }

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setLogo(null);
      setError('Choose a PNG, JPEG, or WebP logo file.');
      event.target.value = '';
      return;
    }
    if (file.size > 512 * 1024) {
      setLogo(null);
      setError('Logo files must be 512 KB or smaller.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('The selected logo could not be read.');
        return;
      }
      setLogo({
        dataUrl: reader.result,
        fileName: file.name,
        mimeType: file.type,
      });
      setControls(initialLogoControls);
    };
    reader.onerror = () => setError('The selected logo could not be read.');
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!selectedProduct || !logo) {
      setError('Select a catalogue product and upload a logo before submitting.');
      return;
    }

    setLoading(true);
    try {
      const response = await createQuotation({
        products: [{
          productId: String(selectedProduct._id),
          quantity: Number(quantity),
        }],
        customizationRequirements: requirements.trim(),
        message: 'Please review this visual branding mockup for a quotation. No printing or production is implied.',
        branding: {
          productId: String(selectedProduct._id),
          logoDataUrl: logo.dataUrl,
          logoFileName: logo.fileName,
          logoMimeType: logo.mimeType,
          logoScale: controls.scale,
          logoPositionX: controls.positionX,
          logoPositionY: controls.positionY,
        },
      });
      setQuotationNumber(response.data.quotationNumber);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The branding enquiry could not be submitted.');
    } finally {
      setLoading(false);
    }
  };

  if (quotationNumber) {
    return (
      <section className="branding-page">
        <div className="container">
          <div className="account-success" role="status">
            <span className="account-success-icon"><ImagePlus size={25} /></span>
            <span className="eyebrow"><span className="eyebrow-line" /> Branding enquiry submitted</span>
            <h1>Your mockup is ready for discussion.</h1>
            <p>Quotation request <strong>{quotationNumber}</strong> includes your logo and preview settings. This is a visual reference only; EcoPack has not arranged printing or manufacturing.</p>
            <div className="account-success-actions">
              <Link className="button button-primary" to={`/account/quotations/${encodeURIComponent(quotationNumber)}`}>View enquiry <ArrowRight size={15} /></Link>
              <Link className="button button-outline" to="/account/quotations">My quotations</Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="branding-page">
      <div className="container">
        <div className="account-breadcrumb"><Link to="/">Home</Link><span>/</span><span>Custom branding</span></div>
        <div className="branding-heading">
          <span className="eyebrow"><span className="eyebrow-line" /> Visual mockup & quotation enquiry</span>
          <h1>Picture your logo on the packaging.</h1>
          <p>Build a simple preview and send the requirements to EcoPack for sourcing review.</p>
        </div>

        {error && <div className="account-error" role="alert"><ShieldAlert size={17} /><span>{error}</span></div>}
        {!loadingProducts && products.length === 0 && !error && (
          <div className="account-empty"><span><ImagePlus size={25} /></span><h2>No catalogue products yet</h2><p>Active products are required before creating a branding mockup.</p></div>
        )}
        {loadingProducts && <div className="account-state" role="status">Loading catalogue products…</div>}
        {!loadingProducts && products.length > 0 && (
          <div className="branding-layout">
            <form className="account-panel branding-controls" onSubmit={handleSubmit}>
              <h2>Mockup details</h2>
              <label className="checkout-field">
                <span>Packaging product <i>*</i></span>
                <select value={productId} onChange={changeProduct} required>
                  {products.map((product) => <option value={product._id} key={product._id}>{product.name}{product.isDemoData ? ' — demo listing' : ''}</option>)}
                </select>
              </label>
              <label className="checkout-field">
                <span>Requested quantity <i>*</i></span>
                <input type="number" min={selectedProduct?.minimumOrderQuantity || 1} max="1000000" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
                {selectedProduct && <small>Minimum {selectedProduct.minimumOrderQuantity.toLocaleString('en-IN')} units</small>}
              </label>
              <label className="checkout-field">
                <span>Business logo <i>*</i></span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} required={!logo} />
                <small>PNG, JPEG, or WebP, up to 512 KB.</small>
              </label>
              <label className="checkout-field">
                <span>Customization requirements <i>*</i></span>
                <textarea rows="4" maxLength={1000} value={requirements} onChange={(event) => setRequirements(event.target.value)} placeholder="Describe placement, print area, colours, or other requirements." required />
              </label>

              {logo && (
                <div className="branding-sliders">
                  <label>
                    <span>Logo size</span><output>{Math.round(controls.scale * 100)}%</output>
                    <input type="range" min="0.5" max="1.5" step="0.05" value={controls.scale} onChange={(event) => setControls((current) => ({ ...current, scale: Number(event.target.value) }))} />
                  </label>
                  <label>
                    <span>Horizontal position</span><output>{controls.positionX}%</output>
                    <input type="range" min="10" max="90" step="1" value={controls.positionX} onChange={(event) => setControls((current) => ({ ...current, positionX: Number(event.target.value) }))} />
                  </label>
                  <label>
                    <span>Vertical position</span><output>{controls.positionY}%</output>
                    <input type="range" min="10" max="90" step="1" value={controls.positionY} onChange={(event) => setControls((current) => ({ ...current, positionY: Number(event.target.value) }))} />
                  </label>
                </div>
              )}

              <div className="account-notice"><ShieldAlert size={16} /><span>Mockup only. Actual print methods, colours, materials, supplier availability, and pricing require confirmation.</span></div>
              <button className="button button-primary branding-submit" type="submit" disabled={loading || !logo}>
                {loading ? 'Submitting enquiry…' : 'Submit customization enquiry'} {!loading && <ArrowRight size={15} />}
              </button>
            </form>

            <aside className="account-panel branding-preview-panel">
              <div className="branding-preview-heading"><div><span className="eyebrow"><span className="eyebrow-line" /> Preview</span><h2>{selectedProduct?.name || 'Select a product'}</h2></div><span>Visual concept</span></div>
              <div className="branding-mockup">
                {selectedProduct && <ProductVisual product={selectedProduct} />}
                {logo && (
                  <div
                    className="branding-mockup-logo"
                    style={{
                      left: `${controls.positionX}%`,
                      top: `${controls.positionY}%`,
                      width: `${56 * controls.scale}px`,
                    }}
                  >
                    <img src={logo.dataUrl} alt="Uploaded business logo preview" />
                  </div>
                )}
              </div>
              <p>Preview is illustrative and does not represent a production sample or confirmed print result.</p>
              {selectedProduct?.isDemoData && <div className="branding-demo-note"><ShieldAlert size={14} /> Product details and pricing are demonstration data.</div>}
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}

export default BrandingPage;
