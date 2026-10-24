import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { requestEmailCode } from '../services/mockAuthApi.js';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSending(true);
    try {
      const result = await requestEmailCode(email);
      navigate('/verify', { state: result });
    } catch (requestError) {
      setError(requestError.message || 'Could not send a code. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthLayout>
      <section className="auth-card" aria-labelledby="login-title">
        <span className="auth-icon"><MailIcon /></span>
        <span className="eyebrow">WELCOME TO DAYMARK</span>
        <h1 id="login-title">A fresh start,<br />every day.</h1>
        <p className="auth-description">Sign in with your email. We’ll send you a one-time code—no password needed.</p>
        <form className="auth-form" onSubmit={submit}>
          <label className="form-label" htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            className="form-input"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          {error && <p className="auth-message error-message" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={sending}>
            {sending ? 'Sending code…' : 'Continue'} {!sending && <ArrowIcon />}
          </button>
        </form>
        <p className="auth-privacy">A simple, secure way to pick up where you left off.</p>
      </section>
      <p className="auth-switch">Just exploring? <Link to="/dashboard">Go to the habit tracker</Link></p>
    </AuthLayout>
  );
}

function MailIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m4.5 7 7.5 6 7.5-6" /></svg>; }
function ArrowIcon() { return <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 9h11m-4.5-4.5L14.5 9 10 13.5" /></svg>; }
