import { and, desc, eq, inArray, like, or } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getAdmin } from "@/lib/auth";
import { ORDER_STATUSES, type OrderStatus } from "@/db/schema";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const str = v == null ? "" : String(v);
  // Quote, and defuse spreadsheet formulas (including leading tab/CR).
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status");
  const q = (sp.get("q") ?? "").trim().slice(0, 60);
  const conds = [];
  if (status && (ORDER_STATUSES as readonly string[]).includes(status)) {
    conds.push(eq(s.orders.status, status as OrderStatus));
  }
  if (q) {
    const term = `%${q}%`;
    conds.push(or(like(s.orders.code, term), like(s.orders.phone, term), like(s.orders.customerName, term), like(s.orders.city, term)));
  }
  const where = conds.length ? and(...conds) : undefined;
  const orders = await db.select().from(s.orders).where(where).orderBy(desc(s.orders.createdAt));

  // Batch orderItems queries to stay well below SQLite's parameter limit.
  const byOrder = new Map<number, string[]>();
  const ids = orders.map((o) => o.id);
  for (let i = 0; i < ids.length; i += 400) {
    const chunk = ids.slice(i, i + 400);
    const items = await db.select().from(s.orderItems).where(inArray(s.orderItems.orderId, chunk));
    for (const it of items) {
      const list = byOrder.get(it.orderId) ?? [];
      list.push(`${it.quantity}x ${it.name} ${it.sizeMl}ml`);
      byOrder.set(it.orderId, list);
    }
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
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="lumira-orders-${stamp}.csv"`,
      "cache-control": "no-store",
    },
  });
}
