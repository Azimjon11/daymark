import { createHash, randomBytes } from "node:crypto";
import db from "../db.js";
import { config } from "../config.js";

function readCookie(request, name) {
  const cookies = request.headers.cookie?.split(";") ?? [];
  const entry = cookies.find((cookie) => cookie.trim().startsWith(`${name}=`));
  if (!entry) return null;

  try {
    return decodeURIComponent(entry.trim().slice(name.length + 1));
  } catch {
    return null;
  }
}

function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function createSession(userId) {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const expiresAt = now + config.sessionMaxAgeSeconds * 1000;
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(hashSessionToken(token), userId, expiresAt, now);
  return { token, expiresAt };
}

export function revokeSession(token) {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashSessionToken(token));
}

export function setSessionCookie(response, token) {
  response.cookie(config.sessionCookieName, token, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "strict",
    path: "/",
    maxAge: config.sessionMaxAgeSeconds * 1000,
  });
}

export function clearSessionCookie(response) {
  response.clearCookie(config.sessionCookieName, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "strict",
    path: "/",
  });
}

export function requireAuth(request, response, next) {
  const token = readCookie(request, config.sessionCookieName);
  if (!token) {
    return response.status(401).json({ error: "Authentication required." });
  }

  const session = db.prepare(
    "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?",
  ).get(hashSessionToken(token));
  if (!session || session.expires_at <= Date.now()) {
    if (session) revokeSession(token);
    return response.status(401).json({ error: "Authentication required." });
  }

  request.userId = session.user_id;
  return next();
}

export function getSessionToken(request) {
  return readCookie(request, config.sessionCookieName);
}
