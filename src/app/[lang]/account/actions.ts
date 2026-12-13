"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { normalizeEgyptPhone } from "@/lib/format";
import { createCustomerSession, destroyCustomerSession, getCustomer } from "@/lib/customer";
import { GOVERNORATES } from "@/lib/governorates";
import { isLocale } from "@/lib/i18n";

export type AuthState = { error?: "phone" | "password" | "name" | "exists" | "wrong" | "tooMany"; ok?: boolean } | null;

const attempts = new Map<string, { n: number; at: number }>();
const WINDOW = 10 * 60_000;

function back(form: FormData) {
  const lang = String(form.get("lang") ?? "en");
  const next = String(form.get("next") ?? "");
  // Only allow internal paths
  return next.startsWith("/") && !next.startsWith("//") ? next : `/${isLocale(lang) ? lang : "en"}/account`;
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const phone = normalizeEgyptPhone(String(form.get("phone") ?? ""));
  const password = String(form.get("password") ?? "");
  const email = String(form.get("email") ?? "").trim().slice(0, 120);
  if (name.length < 2) return { error: "name" };
  if (!phone) return { error: "phone" };
  if (password.length < 8) return { error: "password" };
  const exists = await db.select({ id: s.customers.id }).from(s.customers).where(eq(s.customers.phone, phone)).get();
  if (exists) return { error: "exists" };
  const lang = String(form.get("lang") ?? "en");
  const [c] = await db
    .insert(s.customers)
    .values({ name, phone, email, passwordHash: await hashPassword(password), locale: isLocale(lang) ? lang : "en" })
    .returning({ id: s.customers.id });
  await createCustomerSession(c.id);
  redirect(back(form));
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const phone = normalizeEgyptPhone(String(form.get("phone") ?? ""));
  const password = String(form.get("password") ?? "");
  if (!phone) return { error: "phone" };
  const a = attempts.get(phone);
  if (a && a.n >= 6 && Date.now() - a.at < WINDOW) return { error: "tooMany" };
  const c = await db.select().from(s.customers).where(eq(s.customers.phone, phone)).get();
  if (!c || !(await verifyPassword(password, c.passwordHash))) {
    attempts.set(phone, { n: (a && Date.now() - a.at < WINDOW ? a.n : 0) + 1, at: Date.now() });
    return { error: "wrong" };
  }
  attempts.delete(phone);
  await createCustomerSession(c.id);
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
  const gov = String(form.get("governorate") ?? "");
  await db
    .update(s.customers)
    .set({
      name,
      email: String(form.get("email") ?? "").trim().slice(0, 120),
      governorate: GOVERNORATES.some((g) => g.code === gov) ? gov : "",
      city: String(form.get("city") ?? "").trim().slice(0, 80),
      address: String(form.get("address") ?? "").trim().slice(0, 300),
      updatedAt: new Date(),
    })
    .where(eq(s.customers.id, me.id));
  return { ok: true };
}
