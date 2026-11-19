const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-only-secret-that-is-long-enough-for-tests";
process.env.ADMIN_EMAIL = "admin@example.test";
process.env.ADMIN_PASSWORD = "test-only-admin-password";

const app = require("./index");
let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("admin product mutations reject unauthenticated requests", async () => {
  const response = await fetch(`${baseUrl}/removeproduct`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: 1 }),
  });

  assert.equal(response.status, 401);
});

test("admin login issues an admin token only for configured credentials", async () => {
  const invalidResponse = await fetch(`${baseUrl}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: "wrong-password" }),
  });
  assert.equal(invalidResponse.status, 401);

  const loginResponse = await fetch(`${baseUrl}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    }),
  });
  const result = await loginResponse.json();

  assert.equal(loginResponse.status, 200);
  assert.equal(result.success, true);
  assert.equal(jwt.verify(result.token, process.env.JWT_SECRET).role, "admin");
});

test("user tokens cannot access admin product mutations", async () => {
  const userToken = jwt.sign(
    { role: "user", user: { id: "test-user" } },
    process.env.JWT_SECRET,
  );
  const response = await fetch(`${baseUrl}/removeproduct`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({ id: 1 }),
  });

  assert.equal(response.status, 403);
});

test("admin login rejects empty credentials", async () => {
  const response = await fetch(`${baseUrl}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "", password: "" }),
  });

  assert.equal(response.status, 401);
});
