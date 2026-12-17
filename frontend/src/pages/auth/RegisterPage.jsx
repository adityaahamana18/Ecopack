import { useState } from 'react';
import { ArrowRight, Leaf } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const BUSINESS_TYPES = [
  'College canteen',
  'Cafe',
  'Restaurant',
  'Bakery',
  'Food startup',
  'Cloud kitchen',
  'Other',
];

const initialForm = {
  name: '',
  email: '',
  password: '',
  businessName: '',
  businessType: '',
  phone: '',
};

function RegisterPage() {
  const { register, authError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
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
      await register(form);
      const destination = location.state?.from;
      const path = destination?.pathname?.startsWith('/')
        ? `${destination.pathname}${destination.search || ''}${destination.hash || ''}`
        : '/account/orders';
      navigate(path, { replace: true, state: destination?.state });
    } catch (registrationError) {
      setError(registrationError.response?.data?.message || registrationError.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card auth-card-wide">
        <Link className="auth-brand" to="/"><span><Leaf size={19} /></span> EcoPack</Link>
        <span className="eyebrow"><span className="eyebrow-line" /> Customer account</span>
        <h1>Create your account</h1>
        <p className="auth-intro">Set up a customer account to request packaging orders and quotations.</p>
        {(authError || error) && <div className="auth-error" role="alert">{error || authError}</div>}
        <form className="auth-form auth-form-grid" onSubmit={handleSubmit}>
          <label className="checkout-field">
            <span>Your name <i>*</i></span>
            <input name="name" autoComplete="name" value={form.name} onChange={updateField} required minLength={2} maxLength={100} />
          </label>
          <label className="checkout-field">
            <span>Business name <i>*</i></span>
            <input name="businessName" autoComplete="organization" value={form.businessName} onChange={updateField} required minLength={2} maxLength={120} />
          </label>
          <label className="checkout-field">
            <span>Email address <i>*</i></span>
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required maxLength={254} />
          </label>
          <label className="checkout-field">
            <span>Business type <i>*</i></span>
            <select name="businessType" autoComplete="organization-title" value={form.businessType} onChange={updateField} required>
              <option value="">Select a business type</option>
              {BUSINESS_TYPES.map((businessType) => <option key={businessType}>{businessType}</option>)}
            </select>
          </label>
          <label className="checkout-field">
            <span>Phone number</span>
            <input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={updateField} maxLength={20} />
          </label>
          <label className="checkout-field">
            <span>Password <i>*</i></span>
            <input name="password" type="password" autoComplete="new-password" value={form.password} onChange={updateField} required minLength={8} maxLength={72} />
          </label>
          <p className="auth-role-note">Self-registration creates a customer account. Administrator access is provisioned separately.</p>
          <button className="button button-primary auth-submit auth-submit-wide" type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create customer account'} {!submitting && <ArrowRight size={16} />}
          </button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login" state={location.state}>Sign in</Link></p>
      </div>
    </section>
  );
}

export default RegisterPage;
