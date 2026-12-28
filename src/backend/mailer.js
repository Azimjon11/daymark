import nodemailer from "nodemailer";
import { config } from "./config.js";

let transporter;

function getTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) {
    const error = new Error("Email delivery is not configured.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  const port = Number.parseInt(SMTP_PORT, 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    const error = new Error("SMTP port is invalid.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE === "true",
      auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
  }
  return transporter;
}

export async function sendSignInCode(email, code) {
  if (!config.isProduction) {
    console.info(`[development] Sign-in code for ${email}: ${code}`);
    return "console";
  }

  const from = process.env.SMTP_FROM;
  if (!from) {
    const error = new Error("Email sender is not configured.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  await getTransport().sendMail({
    from,
    to: email,
    subject: "Your Daymark sign-in code",
    text: `Your Daymark sign-in code is ${code}. It expires in 10 minutes.`,
    html: `<p>Your Daymark sign-in code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. If you did not request this, you can ignore this email.</p>`,
  });
  return "email";
}
