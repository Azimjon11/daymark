const PENDING_KEY = 'habits-mock-pending-verification';
const SESSION_KEY = 'habits-mock-auth-session';
const CODE_EXPIRY_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;

// These client-side checks only simulate the future API contract; production enforcement must be server-side.
function readPending() {
  try {
    const stored = window.sessionStorage.getItem(PENDING_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.error('Could not read mock verification state:', error);
    throw new Error('Unable to read verification state. Please try again.');
  }
}

function savePending(pending) {
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch (error) {
    console.error('Could not save mock verification state:', error);
    throw new Error('Unable to save verification state. Please try again.');
  }
}

function makeDemoCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function getPendingVerification() {
  const pending = readPending();
  if (!pending) return null;
  return {
    email: pending.email,
    expiresAt: pending.expiresAt,
    resendAvailableAt: pending.resendAvailableAt,
    demoCode: pending.code,
  };
}

export async function requestEmailCode(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = readPending();

  if (existing?.email === normalizedEmail && existing.resendAvailableAt > Date.now()) {
    throw new Error('Please wait before requesting another code.');
  }

  const now = Date.now();
  const pending = {
    email: normalizedEmail,
    code: makeDemoCode(),
    expiresAt: now + CODE_EXPIRY_MS,
    resendAvailableAt: now + RESEND_COOLDOWN_MS,
    attempts: 0,
  };
  savePending(pending);

  return {
    email: pending.email,
    expiresAt: pending.expiresAt,
    resendAvailableAt: pending.resendAvailableAt,
    demoCode: pending.code,
  };
}

export async function verifyEmailCode(code) {
  const pending = readPending();
  if (!pending) throw new Error('Your code has expired. Request a new one to continue.');

  if (pending.expiresAt <= Date.now()) {
    window.sessionStorage.removeItem(PENDING_KEY);
    throw new Error('Your code has expired. Request a new one to continue.');
  }

  if (pending.attempts >= MAX_ATTEMPTS) {
    throw new Error('Too many incorrect attempts. Request a new code to continue.');
  }

  if (code !== pending.code) {
    const attempts = pending.attempts + 1;
    savePending({ ...pending, attempts });
    const remaining = MAX_ATTEMPTS - attempts;
    throw new Error(remaining ? `That code doesn't match. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} left.` : 'Too many incorrect attempts. Request a new code to continue.');
  }

  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      email: pending.email,
      authenticatedAt: Date.now(),
    }));
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch (error) {
    console.error('Could not save mock authentication session:', error);
    throw new Error('Unable to complete sign-in. Please try again.');
  }

  return { email: pending.email };
}
