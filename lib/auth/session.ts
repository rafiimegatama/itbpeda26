/**
 * Stateless signed-cookie sessions. Pure Web Crypto (HMAC-SHA256) so the same
 * code verifies in the Node server AND the edge middleware. No next/headers
 * here — cookie read/write lives in session-cookie.ts.
 *
 * Token = `<userId>.<expiryMs>.<hmac(userId.expiryMs)>` (userId is a cuid, no dots).
 */
export const SESSION_COOKIE = "ibp_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days (seconds)

function getSecret(): string {
  return process.env.SESSION_SECRET || "ibp-dev-insecure-secret-change-me";
}

const enc = new TextEncoder();

function b64url(buf: ArrayBuffer): string {
  let bin = "";
  for (const b of new Uint8Array(buf)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(getSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(payload)));
}

export async function signSession(userId: string): Promise<string> {
  const payload = `${userId}.${Date.now() + SESSION_MAX_AGE * 1000}`;
  return `${payload}.${await sign(payload)}`;
}

export async function verifySession(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const cut = token.lastIndexOf(".");
  if (cut < 0) return null;
  const payload = token.slice(0, cut);
  const sig = token.slice(cut + 1);
  const expected = await sign(payload);
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i += 1) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return null;
  const [userId, expStr] = payload.split(".");
  if (!userId || !expStr || Number(expStr) < Date.now()) return null;
  return userId;
}
