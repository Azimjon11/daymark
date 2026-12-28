import { config } from "./config.js";

export async function sendSignInCode(email, code) {
  if (!config.isProduction) {
    console.info(`[development] Sign-in code for ${email}: ${code}`);
    return "console";
  }

  const apiKey = process.env.RESEND_API_KEY || process.env.RESEND;
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) {
    const error = new Error("Resend email delivery is not configured.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: email,
      subject: "Your Daymark sign-in code",
      text: `Your Daymark sign-in code is ${code}. It expires in 10 minutes.`,
      html: `<p>Your Daymark sign-in code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. If you did not request this, you can ignore this email.</p>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const error = new Error(`Resend rejected the email request with HTTP ${response.status}.`);
    error.code = "ERESEND";
    error.responseCode = response.status;
    throw error;
  }

  return "email";
}
