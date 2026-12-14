import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import Icon from '../components/Icon.jsx';
import { InlineMessage } from '../components/Ui.jsx';
import { AuthScreen } from './Login.jsx';

export default function Register({ onLogin }) {
  const { register } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (values.password !== values.confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      window.location.hash = '/dashboard';
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScreen eyebrow="START WHERE YOU ARE" title={<>Good habits,<br />made visible.</>}>
      <div className="auth-card auth-card-register">
        <div className="auth-card-heading">
          <div className="eyebrow">YOUR SPACE STARTS HERE</div>
          <h1>Create account</h1>
          <p>A few details, then you’re on your way.</p>
        </div>
        <InlineMessage message={error} />
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label" htmlFor="name">Your name</label>
            <input id="name" name="name" className="form-control" value={values.name} onChange={handleChange} autoComplete="name" minLength="2" maxLength="80" required />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" className="form-control" value={values.email} onChange={handleChange} autoComplete="email" required />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" className="form-control" value={values.password} onChange={handleChange} autoComplete="new-password" minLength="8" required />
            <div className="form-text">Use at least 8 characters.</div>
          </div>
          <div className="mb-2">
            <label className="form-label" htmlFor="confirmPassword">Confirm password</label>
            <input id="confirmPassword" name="confirmPassword" type="password" className="form-control" value={values.confirmPassword} onChange={handleChange} autoComplete="new-password" minLength="8" required />
          </div>
          <button className="btn btn-primary w-100 auth-submit" type="submit" disabled={loading}>
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />Creating account…</> : <>Create account <Icon name="chevron" size={17} /></>}
          </button>
        </form>
        <div className="auth-switch">Already have an account? <button type="button" onClick={onLogin}>Sign in</button></div>
      </div>
      <div className="auth-privacy"><span className="status-dot" /> Your activity data is private to your account.</div>
    </AuthScreen>
  );
}
