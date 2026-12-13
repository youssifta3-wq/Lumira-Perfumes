"use server";

import { and, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getCustomer } from "@/lib/customer";

export type ReviewState = { ok?: boolean; error?: "name" | "rating" | "body" | "generic" } | null;

const recent = new Map<string, number>();

export async function submitReview(_: ReviewState, form: FormData): Promise<ReviewState> {
  if (String(form.get("website") ?? "").trim()) return { ok: true }; // honeypot
  const productId = Number(form.get("productId"));
  const rating = Number(form.get("rating"));
  const body = String(form.get("body") ?? "").trim().slice(0, 2000);
  const customer = await getCustomer();
  const name = (String(form.get("name") ?? "").trim() || customer?.name || "").slice(0, 60);
  if (!Number.isInteger(productId) || productId <= 0) return { error: "generic" };
  if (name.length < 2) return { error: "name" };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "rating" };
  if (body.length < 10) return { error: "body" };

  const key = `${customer?.id ?? name}:${productId}`;
  if (Date.now() - (recent.get(key) ?? 0) < 60_000) return { ok: true };
  recent.set(key, Date.now());

  const product = await db.query.products.findFirst({ where: eq(s.products.id, productId), columns: { id: true } });
  if (!product) return { error: "generic" };

  let verified = false;
  if (customer) {
    const bought = await db
      .select({ id: s.orderItems.id })
      .from(s.orderItems)
      .innerJoin(s.orders, eq(s.orders.id, s.orderItems.orderId))
      .where(
        and(
          eq(s.orders.customerId, customer.id),
          eq(s.orderItems.productId, productId),
          inArray(s.orders.status, ["delivered"]),
        ),
      )
      .limit(1);
    verified = bought.length > 0;
  }
  await db.insert(s.reviews).values({ productId, customerId: customer?.id ?? null, name, rating, body, verified, status: "pending" });
  return { ok: true };
}
