import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { Coupon } from "@/db/schema";

export type CouponError = "notFound" | "expired" | "notStarted" | "minSubtotal" | "usedUp" | "alreadyUsed";

export type CouponResult =
  | { ok: true; coupon: Coupon; discount: number; freeShipping: boolean }
  | { ok: false; error: CouponError; minSubtotal?: number };

export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");

type QueryRunner = Pick<typeof db, "select">;

/** Checks a code against the bag. `phone` (normalised) enforces one-per-customer codes. */
export async function evaluateCoupon(
  rawCode: string,
  subtotal: number,
  phone?: string | null,
  runner: QueryRunner = db,
): Promise<CouponResult> {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, error: "notFound" };
  const c = await runner.select().from(s.coupons).where(eq(s.coupons.code, code)).get();
  if (!c || !c.active) return { ok: false, error: "notFound" };
  const now = Date.now();
  if (c.startsAt && c.startsAt.getTime() > now) return { ok: false, error: "notStarted" };
  if (c.endsAt && c.endsAt.getTime() < now) return { ok: false, error: "expired" };
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return { ok: false, error: "usedUp" };
  if (subtotal < c.minSubtotal) return { ok: false, error: "minSubtotal", minSubtotal: c.minSubtotal };
  if (c.onePerCustomer && phone) {
    const used = await runner
      .select({ id: s.orders.id })
      .from(s.orders)
      .where(and(eq(s.orders.couponCode, code), eq(s.orders.phone, phone), sql`${s.orders.status} != 'cancelled'`))
      .get();
    if (used) return { ok: false, error: "alreadyUsed" };
  }
  const discount =
    c.type === "percent" ? Math.floor((subtotal * Math.min(100, Math.max(0, c.value))) / 100) : Math.min(subtotal, Math.max(0, c.value));
  return { ok: true, coupon: c, discount, freeShipping: c.freeShipping };
}
