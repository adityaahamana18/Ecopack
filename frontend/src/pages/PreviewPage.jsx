import { ArrowLeft, Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

function PreviewPage({ message }) {
  return (
    <section className="preview-page">
      <div className="preview-card">
        <span className="preview-mark"><Leaf size={24} /></span>
        <span className="eyebrow"><span className="eyebrow-line" /> EcoPack is taking shape</span>
        <h1>Coming up<br /><span>in the next phase.</span></h1>
        <p>{message} This storefront is being built in stages; no product availability or account actions are implied yet.</p>
        <Link className="button button-primary" to="/"><ArrowLeft size={16} /> Back to home</Link>
      </div>
    </section>
  );
}

export default PreviewPage;
