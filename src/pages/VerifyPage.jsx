import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { getPendingVerification, requestEmailCode, verifyEmailCode } from '../services/authApi.js';

export default function VerifyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(() => location.state ?? getPendingVerification());
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil(((pending?.resendAvailableAt ?? 0) - Date.now()) / 1000)),
  );

  useEffect(() => {
    if (!pending) navigate('/login', { replace: true });
  }, [pending, navigate]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil(((pending?.resendAvailableAt ?? 0) - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pending?.resendAvailableAt]);

  const submit = async (event) => {
    event.preventDefault();
    if (code.length !== 6 || busy) return;
    setError('');
    setBusy(true);
    try {
      await verifyEmailCode(pending.email, code);
      navigate('/dashboard', { replace: true });
    } catch (verificationError) {
      setError(verificationError.message || 'Could not verify that code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (secondsLeft > 0 || busy || !pending) return;
    setError('');
    setCode('');
    setBusy(true);
    try {
      const result = await requestEmailCode(pending.email);
      setPending(result);
      setSecondsLeft(Math.ceil((result.resendAvailableAt - Date.now()) / 1000));
    } catch (requestError) {
      setError(requestError.message || 'Could not send a new code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!pending) return null;
  const isConsoleDelivery = pending.deliveryMethod === 'console';

  return (
    <AuthLayout>
      <section className="auth-card verify-card" aria-labelledby="verify-title">
        <span className="auth-icon"><LockIcon /></span>
        <span className="eyebrow">ONE QUICK CHECK</span>
        <h1 id="verify-title">{isConsoleDelivery ? 'Check the backend terminal.' : 'Check your inbox.'}</h1>
        <p className="auth-description">
          {isConsoleDelivery
            ? 'Your 6-digit sign-in code is printed in the terminal running the backend.'
            : <>We sent a 6-digit sign-in code to <strong className="sent-email">{pending.email}</strong>.</>}
        </p>
        <form className="auth-form" onSubmit={submit}>
          <label className="form-label" htmlFor="verification-code">Your verification code</label>
          <input
            id="verification-code"
            className="form-input otp-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="••••••"
            value={code}
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
              setError('');
            }}
            aria-describedby="otp-hint"
            autoFocus
            required
          />
          <span className="otp-hint" id="otp-hint">
            Enter the 6-digit code {isConsoleDelivery ? 'from the backend terminal' : 'from your email'}. Codes expire after 10 minutes.
          </span>
          {error && <p className="auth-message error-message" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy || code.length !== 6}>
            {busy ? 'Checking code…' : 'Verify and continue'} {!busy && <ArrowIcon />}
          </button>
        </form>
        <div className="resend-row">
          <span>{isConsoleDelivery ? 'Need another code?' : 'Didn’t get the email?'}</span>
          <button type="button" className="text-button" onClick={resend} disabled={secondsLeft > 0 || busy}>
            {secondsLeft > 0 ? `Resend in ${formatCountdown(secondsLeft)}` : 'Resend code'}
          </button>
        </div>
        <Link className="change-email" to="/login">← Change email address</Link>
      </section>
    </AuthLayout>
  );
}

function formatCountdown(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function LockIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10" width="15" height="11" rx="2.5" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></svg>; }
function ArrowIcon() { return <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 9h11m-4.5-4.5L14.5 9 10 13.5" /></svg>; }
