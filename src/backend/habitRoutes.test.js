import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

const testDirectory = mkdtempSync(join(tmpdir(), "daymark-api-test-"));
process.env.DB_PATH = join(testDirectory, "test.sqlite");
process.env.AUTH_CODE_SECRET = "test-auth-code-secret-with-more-than-thirty-two-characters";
process.env.NODE_ENV = "test";
process.env.APP_ORIGIN = "http://localhost:5173";
delete process.env.SMTP_HOST;
delete process.env.SMTP_PORT;
delete process.env.SMTP_USER;
delete process.env.SMTP_PASSWORD;
delete process.env.SMTP_FROM;

const [{ default: app }, { default: db }, { config }, { createSession }] = await Promise.all([
  import("./app.js"),
  import("./db.js"),
  import("./config.js"),
  import("./middleware/authMiddleware.js"),
]);

let server;
let baseUrl;
let firstUserToken;
let secondUserToken;

async function api(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (token) headers.set("Cookie", `${config.sessionCookieName}=${token}`);
  if (options.body) headers.set("Content-Type", "application/json");
  return fetch(`${baseUrl}/api${path}`, { ...options, headers });
}

before(async () => {
  const now = Date.now();
  const firstUser = db.prepare(
    "INSERT INTO users (email, created_at) VALUES (?, ?)",
  ).run("first@example.test", now);
  const secondUser = db.prepare(
    "INSERT INTO users (email, created_at) VALUES (?, ?)",
  ).run("second@example.test", now);
  firstUserToken = createSession(Number(firstUser.lastInsertRowid)).token;
  secondUserToken = createSession(Number(secondUser.lastInsertRowid)).token;

  await new Promise((resolve) => {
    server = createServer(app).listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
  db.close();
  rmSync(testDirectory, { recursive: true, force: true });
});

test("health is public and habit routes require authentication", async () => {
  const health = await api("/health");
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const habits = await api("/habits");
  assert.equal(habits.status, 401);
});

test("habit values validate types and remain scoped to their owner", async () => {
  const created = await api("/habits", {
    token: firstUserToken,
    method: "POST",
    body: JSON.stringify({
      name: "Read",
      type: "boolean",
      color: "#56a884",
    }),
  });
  assert.equal(created.status, 201);
  const { habit } = await created.json();

  const savedValue = await api(`/habits/${habit.id}/values/2026-12-29`, {
    token: firstUserToken,
    method: "PUT",
    body: JSON.stringify({ value: false }),
  });
  assert.equal(savedValue.status, 200);

  const listed = await api("/habits", { token: firstUserToken });
  const listedHabits = await listed.json();
  assert.deepEqual(listedHabits.habits[0].values, { "2026-12-29": false });

  const invalidDate = await api(`/habits/${habit.id}/values/2026-02-30`, {
    token: firstUserToken,
    method: "PUT",
    body: JSON.stringify({ value: true }),
  });
  assert.equal(invalidDate.status, 400);

  const otherUserUpdate = await api(`/habits/${habit.id}`, {
    token: secondUserToken,
    method: "PATCH",
    body: JSON.stringify({
      name: "Not mine",
      type: "boolean",
      color: "#56a884",
    }),
  });
  assert.equal(otherUserUpdate.status, 404);
});

test("count habit values must be whole numbers", async () => {
  const created = await api("/habits", {
    token: firstUserToken,
    method: "POST",
    body: JSON.stringify({
      name: "Pages read",
      type: "count",
      unit: "pages",
      color: "#df7e86",
    }),
  });
  assert.equal(created.status, 201);
  const { habit } = await created.json();

  const result = await api(`/habits/${habit.id}/values/2026-12-29`, {
    token: firstUserToken,
    method: "PUT",
    body: JSON.stringify({ value: 1.5 }),
  });
  assert.equal(result.status, 400);
});

test("development sign-in codes print to the backend terminal and then create a session", async () => {
  const email = "signin@example.test";
  const originalInfo = console.info;
  const terminalOutput = [];
  console.info = (...values) => terminalOutput.push(values.join(" "));
  let requestCode;
  try {
    requestCode = await api("/auth/code", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  } finally {
    console.info = originalInfo;
  }

  assert.equal(requestCode.status, 202);
  const responseBody = await requestCode.json();
  assert.equal(responseBody.deliveryMethod, "console");
  assert.equal("code" in responseBody, false);
  assert.match(terminalOutput.join("\n"), new RegExp(`Sign-in code for ${email}: (\\d{6})`));
  const code = terminalOutput.join("\n").match(/Sign-in code for [^:]+: (\d{6})/)[1];

  const wrongCode = await api("/auth/verify", {
    method: "POST",
    body: JSON.stringify({ email, code: "111111" }),
  });
  assert.equal(wrongCode.status, 400);

  const verified = await api("/auth/verify", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
  assert.equal(verified.status, 200);
  const cookie = verified.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);

  const session = await api("/auth/session", {
    headers: { Cookie: cookie.split(";", 1)[0] },
  });
  assert.equal(session.status, 200);
  assert.equal((await session.json()).user.email, email);

  const logout = await api("/auth/logout", {
    method: "POST",
    headers: { Cookie: cookie.split(";", 1)[0] },
  });
  assert.equal(logout.status, 204);
  const revokedSession = await api("/auth/session", {
    headers: { Cookie: cookie.split(";", 1)[0] },
  });
  assert.equal(revokedSession.status, 401);
});
