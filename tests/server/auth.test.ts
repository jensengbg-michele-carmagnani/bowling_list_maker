import test from "node:test";
import assert from "node:assert/strict";
import { createSessionToken, isEmailAllowed, parseAllowedEmails, SESSION_MAX_AGE_SECONDS, verifySessionToken } from "../../server/auth";

const secret = "test-secret-with-at-least-32-characters";

test("una sessione valida viene accettata e scade", async () => {
  const now = Date.UTC(2026, 10, 22);
  const token = await createSessionToken(secret, now);
  assert.equal(await verifySessionToken(token, secret, now + 1000), true);
  assert.equal(await verifySessionToken(token, secret, now + SESSION_MAX_AGE_SECONDS * 1000), false);
});

test("token alterati o firmati con un altro segreto vengono rifiutati", async () => {
  const now = Date.UTC(2026, 10, 22);
  const token = await createSessionToken(secret, now);
  const [expiresAt, signature] = token.split(".");
  assert.equal(await verifySessionToken(`${Number(expiresAt) + 1000}.${signature}`, secret, now), false);
  assert.equal(await verifySessionToken(token, "another-secret-with-at-least-32-chars", now), false);
  assert.equal(await verifySessionToken(undefined, secret, now), false);
  assert.equal(await verifySessionToken("garbage", secret, now), false);
});

test("solo le email autorizzate possono accedere", () => {
  const allowed = parseAllowedEmails(" Titolare@Example.com, staff@example.com ,");
  assert.deepEqual(allowed, ["titolare@example.com", "staff@example.com"]);
  assert.equal(isEmailAllowed(" TITOLARE@example.com ", allowed), true);
  assert.equal(isEmailAllowed("altro@example.com", allowed), false);
  assert.equal(isEmailAllowed("titolare@example.com", parseAllowedEmails(undefined)), false);
});
