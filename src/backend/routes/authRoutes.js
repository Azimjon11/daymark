import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import express from "express";
import db from "../db.js";
import { sendSignInCode } from "../mailer.js";
import {
  clearSessionCookie,
  createSession,
  getSessionToken,
  requireAuth,
  revokeSession,
  setSessionCookie,
} from "../middleware/authMiddleware.js";
import { config } from "../config.js";

const router = express.Router();
const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_DELAY_MS = 30 * 1000;
const MAX_CODE_ATTEMPTS = 5;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const getCodeHash = (email, code) =>
  createHmac("sha256", config.authCodeSecret).update(`${email}:${code}`).digest("hex");

function consumeRateLimit(bucket, subject, limit, windowMs) {
  const now = Date.now();
  db.prepare(
    "DELETE FROM auth_rate_limits WHERE bucket = ? AND window_started_at < ?",
  ).run(bucket, now - windowMs);
  const result = db.prepare(`
    INSERT INTO auth_rate_limits (bucket, subject, window_started_at, request_count)
    VALUES (?, ?, ?, 1)
    ON CONFLICT(bucket, subject) DO UPDATE SET
      window_started_at = CASE
        WHEN ? - window_started_at >= ? THEN ?
        ELSE window_started_at
      END,
      request_count = CASE
        WHEN ? - window_started_at >= ? THEN 1
        ELSE request_count + 1
      END
    RETURNING request_count, window_started_at
  `).get(bucket, subject, now, now, windowMs, now, now, windowMs);

  if (result.request_count > limit) {
    return Math.max(1, Math.ceil((result.window_started_at + windowMs - now) / 1000));
  }
  return 0;
}

function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && emailPattern.test(email) ? email : null;
}

router.post("/code", async (request, response, next) => {
  const email = normalizeEmail(request.body?.email);
  if (!email) return response.status(400).json({ error: "Enter a valid email address." });

  db.prepare("DELETE FROM auth_codes WHERE expires_at <= ?").run(Date.now());
  const ipRetryAfter = consumeRateLimit("email_code_ip", request.ip, 10, 60 * 60 * 1000);
  const emailRetryAfter = consumeRateLimit("email_code_email", email, 3, 10 * 60 * 1000);
  if (ipRetryAfter || emailRetryAfter) {
    const retryAfter = Math.max(ipRetryAfter, emailRetryAfter);
    response.set("Retry-After", String(retryAfter));
    return response.status(429).json({ error: "Too many code requests. Please try again later." });
  }

  const existing = db.prepare(
    "SELECT resend_after FROM auth_codes WHERE email = ?",
  ).get(email);
  if (existing && existing.resend_after > Date.now()) {
    const retryAfter = Math.ceil((existing.resend_after - Date.now()) / 1000);
    response.set("Retry-After", String(retryAfter));
    return response.status(429).json({ error: "Please wait before requesting another code." });
  }

  const code = String(randomInt(100000, 1000000));
  const now = Date.now();
  const codeHash = getCodeHash(email, code);
  db.prepare(`
    INSERT INTO auth_codes (email, code_hash, expires_at, resend_after, attempts, created_at)
    VALUES (?, ?, ?, ?, 0, ?)
    ON CONFLICT(email) DO UPDATE SET
      code_hash = excluded.code_hash,
      expires_at = excluded.expires_at,
      resend_after = excluded.resend_after,
      attempts = 0,
      created_at = excluded.created_at
  `).run(email, codeHash, now + CODE_TTL_MS, now + RESEND_DELAY_MS, now);

  let deliveryMethod;
  try {
    deliveryMethod = await sendSignInCode(email, code);
  } catch (error) {
    db.prepare("DELETE FROM auth_codes WHERE email = ? AND code_hash = ?").run(email, codeHash);
    if (error.code === "EMAIL_NOT_CONFIGURED") {
      return response.status(503).json({ error: "Email delivery is not configured on the server." });
    }
    console.error("Sign-in email delivery failed:", {
      code: error.code,
      command: error.command,
      responseCode: error.responseCode,
    });
    const connectionFailure = new Set([
      "ECONNECTION",
      "ECONNRESET",
      "ETIMEDOUT",
      "ESOCKET",
      "EHOSTUNREACH",
      "ENETUNREACH",
      "ENOTFOUND",
    ]).has(error.code);
    return response.status(503).json({
      error: connectionFailure
        ? "The email provider is unreachable from this machine. Check the network or email provider settings."
        : "Could not send your sign-in email. Check the backend logs and try again.",
    });
  }

  return response.status(202).json({
    email,
    expiresAt: now + CODE_TTL_MS,
    resendAvailableAt: now + RESEND_DELAY_MS,
    deliveryMethod,
  });
});

router.post("/verify", (request, response) => {
  const email = normalizeEmail(request.body?.email);
  const code = request.body?.code;
  if (!email || typeof code !== "string" || !/^\d{6}$/.test(code)) {
    return response.status(400).json({ error: "Enter a valid email and 6-digit code." });
  }

  const challenge = db.prepare(
    "SELECT code_hash, expires_at, attempts FROM auth_codes WHERE email = ?",
  ).get(email);
  if (!challenge || challenge.expires_at <= Date.now()) {
    if (challenge) db.prepare("DELETE FROM auth_codes WHERE email = ?").run(email);
    return response.status(400).json({ error: "Your code expired. Request a new one to continue." });
  }
  if (challenge.attempts >= MAX_CODE_ATTEMPTS) {
    return response.status(429).json({ error: "Too many incorrect attempts. Request a new code." });
  }

  const expectedHash = Buffer.from(challenge.code_hash, "hex");
  const suppliedHash = Buffer.from(getCodeHash(email, code), "hex");
  if (expectedHash.length !== suppliedHash.length || !timingSafeEqual(expectedHash, suppliedHash)) {
    const attempts = challenge.attempts + 1;
    db.prepare("UPDATE auth_codes SET attempts = ? WHERE email = ?").run(attempts, email);
    const remaining = MAX_CODE_ATTEMPTS - attempts;
    return response.status(400).json({
      error: remaining
        ? `That code does not match. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} left.`
        : "Too many incorrect attempts. Request a new code.",
    });
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    const now = Date.now();
    db.prepare("INSERT OR IGNORE INTO users (email, created_at) VALUES (?, ?)").run(email, now);
    const user = db.prepare("SELECT id, email FROM users WHERE email = ?").get(email);
    db.prepare("DELETE FROM auth_codes WHERE email = ?").run(email);
    const session = createSession(user.id);
    db.exec("COMMIT");
    setSessionCookie(response, session.token);
    return response.json({ user: { id: user.id, email: user.email } });
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
});

router.get("/session", requireAuth, (request, response) => {
  const user = db.prepare("SELECT id, email FROM users WHERE id = ?").get(request.userId);
  if (!user) return response.status(401).json({ error: "Authentication required." });
  return response.json({ user });
});

router.post("/logout", (request, response) => {
  const token = getSessionToken(request);
  if (token) revokeSession(token);
  clearSessionCookie(response);
  return response.status(204).end();
});

export default router;
