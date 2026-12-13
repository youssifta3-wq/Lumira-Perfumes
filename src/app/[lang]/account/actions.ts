"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/password";
import { normalizeEgyptPhone } from "@/lib/format";
import { createCustomerSession, destroyCustomerSession, getCustomer } from "@/lib/customer";
import { GOVERNORATES } from "@/lib/governorates";
import { isLocale } from "@/lib/i18n";
import { RateLimiter, getClientIp } from "@/lib/rate-limit";

export type AuthState = {
  error?: "phone" | "password" | "name" | "email" | "exists" | "wrong" | "tooMany";
  ok?: boolean;
} | null;

const signInByPair = new RateLimiter(6, 10 * 60_000);
const signInByIp = new RateLimiter(24, 10 * 60_000);
const signUpByIp = new RateLimiter(6, 30 * 60_000);
const pwChangeLimit = new RateLimiter(5, 10 * 60_000);

function back(form: FormData) {
  const lang = String(form.get("lang") ?? "en");
  const next = String(form.get("next") ?? "");
  // Only allow safe internal paths (blocks //evil.com and /\evil.com)
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
    ? next
    : `/${isLocale(lang) ? lang : "en"}/account`;
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  if (String(form.get("company") ?? "").trim()) return { error: "tooMany" };
  const ip = await getClientIp();
  if (!signUpByIp.take(ip)) return { error: "tooMany" };

  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const phone = normalizeEgyptPhone(String(form.get("phone") ?? ""));
  const password = String(form.get("password") ?? "");
  const email = String(form.get("email") ?? "").trim().slice(0, 120);
  if (name.length < 2) return { error: "name" };
  if (!phone) return { error: "phone" };
  if (email && !z.email().safeParse(email).success) return { error: "email" };
  if (password.length < 8) return { error: "password" };
  const exists = await db.select({ id: s.customers.id }).from(s.customers).where(eq(s.customers.phone, phone)).get();
  if (exists) return { error: "exists" };
  const lang = String(form.get("lang") ?? "en");
  const passwordHash = await hashPassword(password);
  const [c] = await db
    .insert(s.customers)
    .values({ name, phone, email, passwordHash, locale: isLocale(lang) ? lang : "en" })
    .returning({ id: s.customers.id });
  await createCustomerSession(c.id, passwordHash);
  redirect(back(form));
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const phone = normalizeEgyptPhone(String(form.get("phone") ?? ""));
  const password = String(form.get("password") ?? "");
  if (!phone) return { error: "phone" };
  const ip = await getClientIp();
  const pairKey = `${ip}:${phone}`;
  if (signInByPair.isBlocked(pairKey) || signInByIp.isBlocked(ip)) return { error: "tooMany" };
  const c = await db.select().from(s.customers).where(eq(s.customers.phone, phone)).get();
  const ok = await verifyPassword(password, c ? c.passwordHash : DUMMY_HASH);
  if (!c || !ok) {
    signInByPair.hit(pairKey);
    signInByIp.hit(ip);
    return { error: "wrong" };
  }
  signInByPair.reset(pairKey);
  await createCustomerSession(c.id, c.passwordHash);
  redirect(back(form));
}

export async function signOut(form: FormData) {
  await destroyCustomerSession();
  const lang = String(form.get("lang") ?? "en");
  redirect(`/${isLocale(lang) ? lang : "en"}`);
}

export async function updateProfile(_: AuthState, form: FormData): Promise<AuthState> {
  const me = await getCustomer();
  if (!me) return { error: "wrong" };
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (name.length < 2) return { error: "name" };
  const email = String(form.get("email") ?? "").trim().slice(0, 120);
  if (email && !z.email().safeParse(email).success) return { error: "email" };
  const gov = String(form.get("governorate") ?? "");
  await db
    .update(s.customers)
    .set({
      name,
      email,
      governorate: GOVERNORATES.some((g) => g.code === gov) ? gov : "",
      city: String(form.get("city") ?? "").trim().slice(0, 80),
      address: String(form.get("address") ?? "").trim().slice(0, 300),
      updatedAt: new Date(),
    })
    .where(eq(s.customers.id, me.id));
  return { ok: true };
}

export async function changeCustomerPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const me = await getCustomer();
  if (!me) return { error: "wrong" };
  const ip = await getClientIp();
  if (!pwChangeLimit.take(`${ip}:${me.id}`)) return { error: "tooMany" };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 8) return { error: "password" };
  const row = await db.select().from(s.customers).where(eq(s.customers.id, me.id)).get();
  if (!row || !(await verifyPassword(current, row.passwordHash))) return { error: "wrong" };
  const newHash = await hashPassword(next);
  await db.update(s.customers).set({ passwordHash: newHash, updatedAt: new Date() }).where(eq(s.customers.id, me.id));
  await createCustomerSession(me.id, newHash);
  return { ok: true };
}
