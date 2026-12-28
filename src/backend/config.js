import { randomBytes } from "node:crypto";

const isProduction = process.env.NODE_ENV === "production";
const port = Number.parseInt(process.env.PORT ?? "5004", 10);
const trustProxyHops = Number.parseInt(process.env.TRUST_PROXY_HOPS ?? "0", 10);
const appOrigin = new URL(process.env.APP_ORIGIN ?? "http://localhost:5173");

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0) {
  throw new Error("TRUST_PROXY_HOPS must be a non-negative integer.");
}

if (isProduction && !process.env.APP_ORIGIN) {
  throw new Error("APP_ORIGIN must be set to the public frontend origin in production.");
}

if (isProduction && appOrigin.protocol !== "https:") {
  throw new Error("APP_ORIGIN must use HTTPS in production.");
}

if (isProduction && (!process.env.AUTH_CODE_SECRET || process.env.AUTH_CODE_SECRET.length < 32)) {
  throw new Error("AUTH_CODE_SECRET must be set to at least 32 characters in production.");
}

if (isProduction && [
  process.env.SMTP_HOST,
  process.env.SMTP_PORT,
  process.env.SMTP_USER,
  process.env.SMTP_PASSWORD,
  process.env.SMTP_FROM,
].some((value) => !value)) {
  throw new Error("SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and SMTP_FROM are required in production.");
}

export const config = {
  isProduction,
  port,
  trustProxyHops,
  appOrigin: appOrigin.origin,
  authCodeSecret: process.env.AUTH_CODE_SECRET ?? randomBytes(32).toString("hex"),
  sessionCookieName: isProduction ? "__Host-daymark_session" : "daymark_session",
  sessionMaxAgeSeconds: 7 * 24 * 60 * 60,
};
