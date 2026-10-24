import { Link } from 'react-router-dom';

export default function AuthLayout({ children }) {
  return (
    <main className="auth-shell">
      <header className="auth-topbar">
        <Link className="brand" to="/dashboard" aria-label="daymark home">
          <span className="brand-mark"><BrandIcon /></span>
          <span>daymark<span className="brand-period">.</span></span>
        </Link>
        <span className="auth-top-note">A LITTLE BETTER, EVERY DAY</span>
      </header>
      <div className="auth-content">{children}</div>
      <footer className="auth-footer">
        <span>Made for the little things that add up.</span>
        <span>TAKE IT ONE DAY AT A TIME <span className="footer-sun">✳</span></span>
      </footer>
    </main>
  );
}

function BrandIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7" /><path d="M12 22a10 10 0 1 0-10-10" /></svg>;
}
