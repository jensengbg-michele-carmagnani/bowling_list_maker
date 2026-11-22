export const SESSION_COOKIE = "blm_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const encoder = new TextEncoder();

async function sign(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export async function createSessionToken(secret: string, now = Date.now()) {
  const expiresAt = String(now + SESSION_MAX_AGE_SECONDS * 1000);
  return `${expiresAt}.${await sign(expiresAt, secret)}`;
}

export async function verifySessionToken(token: string | undefined, secret: string, now = Date.now()) {
  if (!token) return false;
  const [expiresAt, signature, ...extra] = token.split(".");
  if (!expiresAt || !signature || extra.length || !/^\d+$/.test(expiresAt)) return false;
  if (Number(expiresAt) <= now) return false;
  return constantTimeEqual(signature, await sign(expiresAt, secret));
}

export async function passwordMatches(candidate: string, expected: string, secret: string) {
  const [left, right] = await Promise.all([sign(candidate, secret), sign(expected, secret)]);
  return constantTimeEqual(left, right);
}

export function getAuthConfig() {
  const password = process.env.APP_PASSWORD;
  const secret = process.env.AUTH_SECRET;
  return password && secret && secret.length >= 32 ? { password, secret } : null;
}
