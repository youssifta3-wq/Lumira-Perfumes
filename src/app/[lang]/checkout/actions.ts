"use server";

import { randomInt } from "node:crypto";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { GOVERNORATES } from "@/lib/governorates";
import { normalizeEgyptPhone } from "@/lib/format";
import { getSettings, shippingFee } from "@/lib/settings";
import { isLocale } from "@/lib/i18n";
import { evaluateCoupon, normalizeCode, type CouponError } from "@/lib/coupons";
import { getCustomer } from "@/lib/customer";
import { notifyNewOrder } from "@/lib/notify";
import { signOrderToken } from "@/lib/order-token";
import { RateLimiter, getClientIp } from "@/lib/rate-limit";

export type CheckoutState =
  | { ok: true; code: string; token: string }
  | {
      ok: false;
      fieldErrors?: Partial<Record<"name" | "phone" | "altPhone" | "email" | "governorate" | "city" | "address", true>>;
      error?: "stock" | "empty" | "generic" | "coupon";
      couponError?: CouponError;
      /** Current stock per variant, so the bag can correct itself. */
      stock?: Record<number, number>;
    }
  | null;

const orderLimit = new RateLimiter(10, 15 * 60_000);
const couponCheckLimit = new RateLimiter(20, 5 * 60_000);

class CouponAbortError extends Error {
  constructor(public readonly couponError: CouponError) {
    super("COUPON");
  }
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => "LM-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

const govCodes = GOVERNORATES.map((g) => g.code) as [string, ...string[]];

const Lines = z
  .array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(10) }))
  .max(30);

export async function placeOrder(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  // Honeypot: real people never fill this.
  if (String(form.get("company") ?? "").trim()) return { ok: false, error: "generic" };

  const ip = await getClientIp();
  if (!orderLimit.take(ip)) return { ok: false, error: "generic" };

  const locale = String(form.get("locale") ?? "en");
  const raw = {
    name: String(form.get("name") ?? "").trim(),
    phone: String(form.get("phone") ?? ""),
    altPhone: String(form.get("altPhone") ?? ""),
    email: String(form.get("email") ?? "").trim(),
    governorate: String(form.get("governorate") ?? ""),
    city: String(form.get("city") ?? "").trim(),
    address: String(form.get("address") ?? "").trim(),
    notes: String(form.get("notes") ?? "").trim().slice(0, 500),
  };

  const fieldErrors: NonNullable<Extract<CheckoutState, { ok: false }>["fieldErrors"]> = {};
  if (raw.name.length < 3 || raw.name.length > 80) fieldErrors.name = true;
  const phone = normalizeEgyptPhone(raw.phone);
  if (!phone) fieldErrors.phone = true;
  const altPhone = raw.altPhone.trim() ? normalizeEgyptPhone(raw.altPhone) : "";
  if (altPhone === null) fieldErrors.altPhone = true;
  if (raw.email && !z.email().safeParse(raw.email).success) fieldErrors.email = true;
  if (!z.enum(govCodes).safeParse(raw.governorate).success) fieldErrors.governorate = true;
  if (raw.city.length < 2 || raw.city.length > 80) fieldErrors.city = true;
  if (raw.address.length < 8 || raw.address.length > 300) fieldErrors.address = true;
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

  let lines: z.infer<typeof Lines>;
  try {
    lines = Lines.parse(JSON.parse(String(form.get("lines") ?? "[]")));
  } catch {
    return { ok: false, error: "generic" };
  }
  // Merge duplicate variants
  const merged = new Map<number, number>();
  for (const l of lines) merged.set(l.variantId, Math.min(10, (merged.get(l.variantId) ?? 0) + l.quantity));
  if (merged.size === 0) return { ok: false, error: "empty" };

  const ids = [...merged.keys()];
  const rows = await db
    .select({
      variantId: s.variants.id,
      productId: s.products.id,
      sizeMl: s.variants.sizeMl,
      price: s.variants.price,
      stock: s.variants.stock,
      nameEn: s.products.nameEn,
      status: s.products.status,
    })
    .from(s.variants)
    .innerJoin(s.products, eq(s.products.id, s.variants.productId))
    .where(inArray(s.variants.id, ids));

  const stockMap: Record<number, number> = {};
  for (const id of ids) stockMap[id] = 0;
  for (const r of rows) stockMap[r.variantId] = r.status === "active" ? r.stock : 0;
  const short = ids.some((id) => (stockMap[id] ?? 0) < merged.get(id)!);
  if (short) return { ok: false, error: "stock", stock: stockMap };

  const images = await db
    .select({ productId: s.productImages.productId, url: s.productImages.url, sortOrder: s.productImages.sortOrder })
    .from(s.productImages)
    .where(inArray(s.productImages.productId, rows.map((r) => r.productId)));
  const firstImage = (pid: number) =>
    images.filter((i) => i.productId === pid).sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ?? "";

  const subtotal = rows.reduce((a, r) => a + r.price * merged.get(r.variantId)!, 0);
  const settings = await getSettings();
  const baseShipping = shippingFee(settings, raw.governorate, subtotal);
  const couponInput = normalizeCode(String(form.get("coupon") ?? ""));
  const customer = await getCustomer();

  try {
    const placed = await db.transaction(async (tx) => {
      // Re-validate coupon atomically inside the transaction (enforces onePerCustomer & active window).
      let discount = 0;
      let couponCode = "";
      let shipping = baseShipping;
      if (couponInput) {
        const c = await evaluateCoupon(couponInput, subtotal, phone, tx);
        if (!c.ok) throw new CouponAbortError(c.error);
        discount = c.discount;
        couponCode = c.coupon.code;
        if (c.freeShipping) shipping = 0;
      }

      // Reserve stock atomically; abort if anything sold out in the meantime.
      for (const [variantId, qty] of merged) {
        const res = await tx
          .update(s.variants)
          .set({ stock: sql`${s.variants.stock} - ${qty}` })
          .where(and(eq(s.variants.id, variantId), gte(s.variants.stock, qty)));
        if (res.rowsAffected !== 1) throw new Error("STOCK");
      }
      let code = makeCode();
      for (let i = 0; i < 5; i++) {
        const clash = await tx.select({ id: s.orders.id }).from(s.orders).where(eq(s.orders.code, code)).get();
        if (!clash) break;
        code = makeCode();
      }
      const [order] = await tx
        .insert(s.orders)
        .values({
          code,
          customerName: raw.name,
          phone: phone!,
          altPhone: altPhone || "",
          email: raw.email,
          governorate: raw.governorate,
          city: raw.city,
          address: raw.address,
          notes: raw.notes,
          subtotal,
          shipping,
          discount,
          couponCode,
          customerId: customer?.id ?? null,
          total: Math.max(0, subtotal - discount) + shipping,
          paymentMethod: "cod",
          locale: isLocale(locale) ? locale : "en",
        })
        .returning();
      if (couponCode) {
        const res = await tx
          .update(s.coupons)
          .set({ usedCount: sql`${s.coupons.usedCount} + 1` })
          .where(and(eq(s.coupons.code, couponCode), sql`(${s.coupons.usageLimit} IS NULL OR ${s.coupons.usedCount} < ${s.coupons.usageLimit})`));
        if (res.rowsAffected !== 1) throw new CouponAbortError("usedUp");
      }
      const items = await tx
        .insert(s.orderItems)
        .values(
          rows.map((r) => ({
            orderId: order.id,
            productId: r.productId,
            variantId: r.variantId,
            name: r.nameEn,
            sizeMl: r.sizeMl,
            unitPrice: r.price,
            quantity: merged.get(r.variantId)!,
            image: firstImage(r.productId),
          })),
        )
        .returning();
      await tx.insert(s.orderEvents).values({ orderId: order.id, status: "pending", note: "Order placed on the website" });
      // Remember the address for next time.
      if (customer && !customer.address) {
        await tx
          .update(s.customers)
          .set({ governorate: raw.governorate, city: raw.city, address: raw.address, updatedAt: new Date() })
          .where(eq(s.customers.id, customer.id));
      }
      return { code, order, items };
    });
    const token = signOrderToken(placed.code, placed.order.phone);
    after(() => notifyNewOrder(placed.order, placed.items, token));
    revalidatePath("/", "layout");
    revalidatePath("/api/catalog");
    return { ok: true, code: placed.code, token };
  } catch (e) {
    if (e instanceof CouponAbortError) return { ok: false, error: "coupon", couponError: e.couponError };
    if (e instanceof Error && e.message === "STOCK") {
      const fresh = await db.select({ id: s.variants.id, stock: s.variants.stock }).from(s.variants).where(inArray(s.variants.id, ids));
      return { ok: false, error: "stock", stock: Object.fromEntries(fresh.map((f) => [f.id, f.stock])) };
    }
    console.error("placeOrder failed", e);
    return { ok: false, error: "generic" };
  }
}

/** Live check while the customer types a code. The order is checked again when placed. */
export async function checkCoupon(code: string, subtotal: number) {
  const ip = await getClientIp();
  if (!couponCheckLimit.take(ip)) return { ok: false as const, error: "notFound" as const };
  const r = await evaluateCoupon(String(code).slice(0, 40), Math.max(0, Math.floor(Number(subtotal) || 0)));
  return r.ok
    ? { ok: true as const, code: r.coupon.code, discount: r.discount, freeShipping: r.freeShipping, type: r.coupon.type, value: r.coupon.value }
    : { ok: false as const, error: r.error, minSubtotal: r.minSubtotal };
}
