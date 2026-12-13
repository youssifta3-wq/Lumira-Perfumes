import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function orderSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be set (32+ characters).");
    }
    return "dev-only-secret-change-me-dev-only-secret";
  }
  return s;
}

/** Deterministic HMAC token authorizing view access to a specific order page. */
export function signOrderToken(code: string, phone: string): string {
  return createHmac("sha256", orderSecret())
    .update(`order:${code}:${phone}`)
    .digest("base64url")
    .slice(0, 24);
}

export function verifyOrderToken(code: string, phone: string, token: string | undefined): boolean {
  if (!token || token.length !== 24) return false;
  const expected = signOrderToken(code, phone);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}
