import { useState } from 'react';
import { ArrowRight, Leaf } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

function LoginPage() {
  const { login, authError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (event) => {
    setError('');
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signedInUser = await login(form);
      const destination = location.state?.from;
      const hasAllowedDestination = destination?.pathname?.startsWith('/')
        && (signedInUser.role === 'admin'
          ? destination.pathname.startsWith('/admin')
          : !destination.pathname.startsWith('/admin'));
      const path = hasAllowedDestination
        ? `${destination.pathname}${destination.search || ''}${destination.hash || ''}`
        : signedInUser.role === 'admin' ? '/admin' : '/account/orders';
      navigate(path, { replace: true, state: destination?.state });
    } catch (loginError) {
      setError(loginError.response?.data?.message || loginError.message || 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <Link className="auth-brand" to="/"><span><Leaf size={19} /></span> EcoPack</Link>
        <span className="eyebrow"><span className="eyebrow-line" /> Customer account</span>
        <h1>Welcome back</h1>
        <p className="auth-intro">Sign in to submit order requests and track your EcoPack activity.</p>
        {(authError || error) && <div className="auth-error" role="alert">{error || authError}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="checkout-field">
            <span>Email address <i>*</i></span>
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required maxLength={254} />
          </label>
          <label className="checkout-field">
            <span>Password <i>*</i></span>
            <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={updateField} required maxLength={72} />
          </label>
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'} {!submitting && <ArrowRight size={16} />}
          </button>
        </form>
        <p className="auth-switch">New to EcoPack? <Link to="/register" state={location.state}>Create a customer account</Link></p>
      </div>
    </section>
  );
}

export default LoginPage;
