import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import Icon from '../components/Icon.jsx';
import { InlineMessage } from '../components/Ui.jsx';

export default function Login({ onRegister }) {
  const { login } = useAuth();
  const [values, setValues] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(values);
      window.location.hash = '/dashboard';
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScreen eyebrow="A LITTLE BETTER, EVERY DAY" title={<>Your wellness,<br />in rhythm.</>}>
      <div className="auth-card">
        <div className="auth-card-heading">
          <div className="eyebrow">WELCOME BACK</div>
          <h1>Sign in</h1>
          <p>Pick up where you left off.</p>
        </div>
        <InlineMessage message={error} />
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label" htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" className="form-control" value={values.email} onChange={handleChange} autoComplete="email" required />
          </div>
          <div className="mb-2">
            <label className="form-label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" className="form-control" value={values.password} onChange={handleChange} autoComplete="current-password" minLength="8" required />
          </div>
          <button className="btn btn-primary w-100 auth-submit" type="submit" disabled={loading}>
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />Signing in…</> : <>Sign in <Icon name="chevron" size={17} /></>}
          </button>
        </form>
        <div className="auth-switch">New to FitTrack? <button type="button" onClick={onRegister}>Create an account</button></div>
      </div>
      <div className="auth-privacy"><span className="status-dot" /> Your activity data is private to your account.</div>
    </AuthScreen>
  );
}

function AuthScreen({ eyebrow, title, children }) {
  return (
    <main className="auth-page">
      <section className="auth-story">
        <a className="brand brand-light" href="#/login">
          <span className="brand-mark"><Icon name="activity" size={21} /></span>
          <span>fittrack<span className="brand-period">.</span></span>
        </a>
        <div className="auth-story-copy">
          <span className="auth-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          <p>A calmer way to keep track of the habits that help you feel your best.</p>
        </div>
        <div className="auth-story-foot">MOVE WITH INTENTION · REST WITH PURPOSE</div>
      </section>
      <section className="auth-form-side">{children}</section>
    </main>
  );
}

export { AuthScreen };
