"use server";

import { after } from "next/server";
import { db, schema as s } from "@/db";
import { normalizeEgyptPhone } from "@/lib/format";
import { notifyMessage } from "@/lib/notify";

export type ContactState = { ok?: boolean; error?: "name" | "message" | "reach" } | null;

const recent = new Map<string, number>();

export async function sendMessage(_: ContactState, form: FormData): Promise<ContactState> {
  if (String(form.get("company") ?? "").trim()) return { ok: true }; // honeypot
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const phoneRaw = String(form.get("phone") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().slice(0, 120);
  const body = String(form.get("message") ?? "").trim().slice(0, 3000);
  const topic = ["general", "order", "wholesale", "other"].includes(String(form.get("topic"))) ? String(form.get("topic")) : "general";
  if (name.length < 2) return { error: "name" };
  if (body.length < 10) return { error: "message" };
  const phone = phoneRaw ? (normalizeEgyptPhone(phoneRaw) ?? phoneRaw.slice(0, 20)) : "";
  if (!phone && !/^\S+@\S+\.\S+$/.test(email)) return { error: "reach" };
  const key = phone || email;
  if (Date.now() - (recent.get(key) ?? 0) < 30_000) return { ok: true };
  recent.set(key, Date.now());
  const [msg] = await db.insert(s.messages).values({ name, phone, email, topic, body }).returning();
  after(() => notifyMessage(msg));
  return { ok: true };
}
