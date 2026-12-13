import "server-only";
import { headers } from "next/headers";

type Bucket = { count: number; resetAt: number };

const MAX_KEYS = 5000;

/**
 * Lightweight bounded in-memory sliding/fixed-window rate limiter.
 * Suitable for single-instance Railway/Node deployments; prevents memory leaks
 * by pruning expired entries and capping total keys.
 */
export class RateLimiter {
  private map = new Map<string, Bucket>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  private prune(now: number) {
    if (this.map.size < MAX_KEYS) return;
    for (const [k, v] of this.map) {
      if (v.resetAt <= now) this.map.delete(k);
    }
    if (this.map.size >= MAX_KEYS) {
      // Evict oldest insertion entries if still at cap.
      let drop = Math.ceil(MAX_KEYS * 0.2);
      for (const k of this.map.keys()) {
        this.map.delete(k);
        if (--drop <= 0) break;
      }
    }
  }

  /** Returns true if allowed, false if rate-limited. Consumes one slot when allowed. */
  take(key: string): boolean {
    const now = Date.now();
    this.prune(now);
    const b = this.map.get(key);
    if (!b || b.resetAt <= now) {
      this.map.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    if (b.count >= this.limit) return false;
    b.count += 1;
    return true;
  }

  /** Checks whether the key is currently blocked without incrementing. */
  isBlocked(key: string): boolean {
    const b = this.map.get(key);
    return !!b && b.resetAt > Date.now() && b.count >= this.limit;
  }

  /** Records a failed attempt against the key. */
  hit(key: string) {
    this.take(key);
  }

  /** Resets the key (e.g. after successful login). */
  reset(key: string) {
    this.map.delete(key);
  }
}

/** Extracts the client IP behind Railway / reverse proxies, falling back to "local". */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return (h.get("x-real-ip") ?? "local").trim().slice(0, 64);
}
