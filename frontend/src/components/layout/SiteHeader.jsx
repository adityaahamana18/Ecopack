import { useState } from 'react';
import { ArrowUpRight, Leaf, Menu, ShoppingCart, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const navigation = [
  { label: 'Packaging', href: '/products' },
  { label: 'AI assistant', href: '/assistant' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Our approach', href: '/#our-approach' },
];

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { itemCount } = useCart();
  const { user, logout } = useAuth();
  const [authActionError, setAuthActionError] = useState('');

  const closeMenu = () => setMenuOpen(false);
  const handleLogout = async () => {
    setAuthActionError('');
    try {
      await logout();
      closeMenu();
    } catch (logoutError) {
      setAuthActionError(logoutError.message || 'Sign-out could not be completed.');
    }
  };

  return (
    <>
      <div className="announcement-bar">
        <span className="announcement-dot" />
        <span>A sourcing-first packaging marketplace for food businesses in India</span>
      </div>
      <header className="site-header">
        <div className="container nav-container">
          <Link className="brand" to="/" aria-label="EcoPack home" onClick={closeMenu}>
            <span className="brand-mark"><Leaf size={21} strokeWidth={2.2} /></span>
            <span className="brand-name">eco<span>pack</span></span>
          </Link>

          <nav className={`primary-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            {navigation.map((item) => (
              <Link key={item.label} to={item.href} onClick={closeMenu}>
                {item.label}
              </Link>
            ))}
            {user?.role === 'customer' && (
              <>
                <Link className="mobile-account-nav-link" to="/account/orders" onClick={closeMenu}>My orders</Link>
                <Link className="mobile-account-nav-link" to="/account/quotations" onClick={closeMenu}>My quotations</Link>
              </>
            )}
            {user?.role === 'admin' && <Link className="mobile-account-nav-link" to="/admin" onClick={closeMenu}>Admin dashboard</Link>}
            <div className="mobile-nav-actions">
              {user ? (
                <button className="button button-outline" type="button" onClick={handleLogout}>Sign out</button>
              ) : (
                <>
                  <Link className="button button-outline" to="/login" onClick={closeMenu}>Sign in</Link>
                  <Link className="button button-primary" to="/register" onClick={closeMenu}>Create account</Link>
                </>
              )}
            </div>
          </nav>

          <div className="nav-actions">
            <Link className="nav-cart" to="/cart" aria-label={`Cart, ${itemCount} products`}>
              <ShoppingCart size={17} />
              <span>Cart</span>
              {itemCount > 0 && <span className="nav-cart-count">{itemCount}</span>}
            </Link>
            {user?.role === 'admin' ? (
              <>
                <Link className="nav-sign-in" to="/admin">Admin dashboard</Link>
                <button className="nav-sign-in nav-sign-out" type="button" onClick={handleLogout}>Sign out</button>
              </>
            ) : user ? (
              <>
                <Link className="nav-sign-in" to="/account/orders">My orders</Link>
                <Link className="nav-sign-in" to="/account/quotations">My quotations</Link>
                <button className="nav-sign-in nav-sign-out" type="button" onClick={handleLogout}>Sign out</button>
              </>
            ) : (
              <>
                <Link className="nav-sign-in" to="/login">Sign in</Link>
                <Link className="button button-primary nav-cta" to="/register">
                  Get started <ArrowUpRight size={15} />
                </Link>
              </>
            )}
          </div>

          <button
            className="mobile-menu-button"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          {authActionError && <div className="nav-auth-error" role="alert">{authActionError}</div>}
        </div>
      </header>
    </>
  );
}

export default SiteHeader;
