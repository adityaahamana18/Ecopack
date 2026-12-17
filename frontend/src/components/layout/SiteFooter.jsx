import { ArrowUpRight, Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand-block">
          <Link className="brand footer-brand" to="/">
            <span className="brand-mark"><Leaf size={20} strokeWidth={2.2} /></span>
            <span className="brand-name">eco<span>pack</span></span>
          </Link>
          <p>Sustainable Packaging.<br />Smarter Business.</p>
        </div>

        <div className="footer-column">
          <h2>Explore</h2>
          <Link to="/products">Packaging catalogue</Link>
          <Link to="/assistant">AI packaging assistant</Link>
          <Link to="/branding">Custom branding preview</Link>
          <a href="/#how-it-works">How it works</a>
        </div>

        <div className="footer-column">
          <h2>For business</h2>
          <Link to="/register">Create an account</Link>
          <Link to="/login">Sign in</Link>
          <a href="mailto:hello@ecopack.example">Contact EcoPack <ArrowUpRight size={13} /></a>
          <span className="footer-demo-note">Demo contact — replace before launch</span>
        </div>

        <div className="footer-note">
          <span className="footer-note-icon"><Leaf size={17} /></span>
          <p>Product specifications, pricing, stock, and food-contact performance must be confirmed with suppliers before ordering.</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} EcoPack</span>
        <span>Built for India's food businesses</span>
        <span className="demo-storefront-label"><span /> Demonstration storefront</span>
      </div>
    </footer>
  );
}

export default SiteFooter;
