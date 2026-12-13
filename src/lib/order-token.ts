import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSigningSecret } from "./secret";

/** Deterministic HMAC token authorizing view access to a specific order page. */
export function signOrderToken(code: string, phone: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(`order:${code}:${phone}`)
    .digest("base64url")
    .slice(0, 24);
}

export function verifyOrderToken(code: string, phone: string, token: string | undefined): boolean {
  if (!token || token.length !== 24) return false;
  const expected = signOrderToken(code, phone);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}
