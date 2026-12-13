import { desc, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getAdmin } from "@/lib/auth";
import { ORDER_STATUSES } from "@/db/schema";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const str = v == null ? "" : String(v);
  // Quote, and defuse spreadsheet formulas.
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const status = new URL(req.url).searchParams.get("status");
  const where = status && (ORDER_STATUSES as readonly string[]).includes(status) ? inArray(s.orders.status, [status as (typeof ORDER_STATUSES)[number]]) : undefined;
  const orders = await db.select().from(s.orders).where(where).orderBy(desc(s.orders.createdAt));
  const items = orders.length
    ? await db.select().from(s.orderItems).where(inArray(s.orderItems.orderId, orders.map((o) => o.id)))
    : [];
  const byOrder = new Map<number, string[]>();
  for (const it of items) {
    const list = byOrder.get(it.orderId) ?? [];
    list.push(`${it.quantity}x ${it.name} ${it.sizeMl}ml`);
    byOrder.set(it.orderId, list);
  }
  const head = ["Code", "Date", "Status", "Name", "Phone", "Alt phone", "Email", "Governorate", "City", "Address", "Items", "Subtotal", "Discount", "Coupon", "Shipping", "Total (COD)", "Notes"];
  const lines = [head.map(cell).join(",")];
  for (const o of orders)
    lines.push(
      [o.code, o.createdAt.toISOString(), o.status, o.customerName, o.phone, o.altPhone, o.email, o.governorate, o.city, o.address, (byOrder.get(o.id) ?? []).join("; "), o.subtotal, o.discount, o.couponCode, o.shipping, o.total, o.notes]
        .map(cell)
        .join(","),
    );
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="lumira-orders-${stamp}.csv"`,
      "cache-control": "no-store",
    },
  });
}
