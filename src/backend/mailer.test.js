import assert from "node:assert/strict";
import { test } from "node:test";

process.env.NODE_ENV = "production";
process.env.APP_ORIGIN = "https://daymark.example.test";
process.env.AUTH_CODE_SECRET = "mailer-test-secret-with-at-least-thirty-two-characters";
delete process.env.RESEND_API_KEY;
process.env.RESEND = "re_test_key";
process.env.RESEND_FROM = "Daymark <daymark@example.test>";

const { sendSignInCode } = await import("./mailer.js");

test("production sends sign-in email through the Resend API", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(JSON.stringify({ id: "email-test-id" }), { status: 200 });
  };

  try {
    const deliveryMethod = await sendSignInCode("user@example.test", "123456");
    const payload = JSON.parse(requestOptions.body);

    assert.equal(deliveryMethod, "email");
    assert.equal(requestUrl, "https://api.resend.com/emails");
    assert.equal(requestOptions.method, "POST");
    assert.equal(requestOptions.headers.Authorization, "Bearer re_test_key");
    assert.equal(payload.from, process.env.RESEND_FROM);
    assert.equal(payload.to, "user@example.test");
    assert.match(payload.text, /123456/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Resend API rejection surfaces its HTTP status", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(null, { status: 422 });

  try {
    await assert.rejects(sendSignInCode("user@example.test", "123456"), {
      code: "ERESEND",
      responseCode: 422,
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
