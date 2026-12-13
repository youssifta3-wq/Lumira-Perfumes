"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { normalizeCode } from "@/lib/coupons";
import { cairoDateToUtc } from "@/lib/format";

/* ───────────── Coupons ───────────── */

export type CouponFormState = { error?: string; ok?: boolean; savedAt?: number } | null;

export async function saveCoupon(_: CouponFormState, form: FormData): Promise<CouponFormState> {
  await requireAdmin();
  const id = Number(form.get("id")) || 0;
  const code = normalizeCode(String(form.get("code") ?? ""));
  const type = form.get("type") === "fixed" ? "fixed" : "percent";
  const value = Math.floor(Number(form.get("value")) || 0);
  const freeShipping = form.get("freeShipping") === "on";
  const minSubtotal = Math.max(0, Math.floor(Number(form.get("minSubtotal")) || 0));
  const limitRaw = String(form.get("usageLimit") ?? "").trim();
  const usageLimit = limitRaw ? Math.max(1, Math.floor(Number(limitRaw) || 0)) : null;
  const onePerCustomer = form.get("onePerCustomer") === "on";
  const startsAt = cairoDateToUtc(String(form.get("startsAt") ?? ""), false);
  const endsAt = cairoDateToUtc(String(form.get("endsAt") ?? ""), true);
  const active = form.get("active") === "on";
  const note = String(form.get("note") ?? "").trim().slice(0, 200);

  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) return { error: "Code: 3 to 24 letters, digits, - or _." };
  if (type === "percent" && (value < 0 || value > 100)) return { error: "A percent discount must be between 0 and 100." };
  if (type === "fixed" && value < 0) return { error: "Amount can't be negative." };
  if (value === 0 && !freeShipping) return { error: "Give a discount, free shipping, or both." };
  if (startsAt && endsAt && endsAt < startsAt) return { error: "The end date is before the start date." };

  const clash = await db.select({ id: s.coupons.id }).from(s.coupons).where(eq(s.coupons.code, code)).get();
  if (clash && clash.id !== id) return { error: `${code} already exists.` };

  const values = { code, type, value, freeShipping, minSubtotal, usageLimit, onePerCustomer, startsAt, endsAt, active, note } as const;
  if (id) await db.update(s.coupons).set(values).where(eq(s.coupons.id, id));
  else await db.insert(s.coupons).values(values);
  revalidatePath("/admin/coupons");
  return { ok: true, savedAt: Date.now() };
}

export async function toggleCoupon(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const row = await db.select().from(s.coupons).where(eq(s.coupons.id, id)).get();
  if (!row) return;
  await db.update(s.coupons).set({ active: !row.active }).where(eq(s.coupons.id, id));
  revalidatePath("/admin/coupons");
}

export async function deleteCoupon(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await db.delete(s.coupons).where(eq(s.coupons.id, id));
  revalidatePath("/admin/coupons");
}

/* ───────────── Reviews ───────────── */

export async function setReviewStatus(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const status = String(form.get("status"));
  if (status === "delete") await db.delete(s.reviews).where(eq(s.reviews.id, id));
  else if (status === "approved" || status === "hidden" || status === "pending")
    await db.update(s.reviews).set({ status }).where(eq(s.reviews.id, id));
  revalidatePath("/", "layout");
  revalidatePath("/api/catalog");
}

/* ───────────── Messages ───────────── */

export async function setMessageStatus(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const status = String(form.get("status"));
  if (status === "new" || status === "read" || status === "archived")
    await db.update(s.messages).set({ status }).where(eq(s.messages.id, id));
  revalidatePath("/admin", "layout");
}
