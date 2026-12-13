import "server-only";
import { and, desc, eq, gte, like, or, sql, count, sum, inArray, ne } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { OrderStatus } from "@/db/schema";

const PAGE = 25;

export async function listOrders({ status, q, page = 1 }: { status?: OrderStatus | "all"; q?: string; page?: number }) {
  const conds = [];
  if (status && status !== "all") conds.push(eq(s.orders.status, status));
  if (q) {
    const term = `%${q.trim()}%`;
    conds.push(or(like(s.orders.code, term), like(s.orders.phone, term), like(s.orders.customerName, term), like(s.orders.city, term)));
  }
  const where = conds.length ? and(...conds) : undefined;
  const [rows, [{ n }]] = await Promise.all([
    db.select().from(s.orders).where(where).orderBy(desc(s.orders.createdAt), desc(s.orders.id)).limit(PAGE).offset((page - 1) * PAGE),
    db.select({ n: count() }).from(s.orders).where(where),
  ]);
  const ids = rows.map((r) => r.id);
  const items = ids.length
    ? await db
        .select({ orderId: s.orderItems.orderId, qty: sum(s.orderItems.quantity) })
        .from(s.orderItems)
        .where(inArray(s.orderItems.orderId, ids))
        .groupBy(s.orderItems.orderId)
    : [];
  return {
    rows: rows.map((r) => ({ ...r, itemCount: Number(items.find((i) => i.orderId === r.id)?.qty ?? 0) })),
    total: n,
    pages: Math.max(1, Math.ceil(n / PAGE)),
  };
}

export async function statusCounts() {
  const rows = await db.select({ status: s.orders.status, n: count() }).from(s.orders).groupBy(s.orders.status);
  const out: Record<string, number> = { all: 0 };
  for (const r of rows) {
    out[r.status] = r.n;
    out.all += r.n;
  }
  return out;
}

export async function getOrder(id: number) {
  const order = await db.select().from(s.orders).where(eq(s.orders.id, id)).get();
  if (!order) return null;
  const [items, events] = await Promise.all([
    db.select().from(s.orderItems).where(eq(s.orderItems.orderId, id)),
    db.select().from(s.orderEvents).where(eq(s.orderEvents.orderId, id)).orderBy(desc(s.orderEvents.createdAt), desc(s.orderEvents.id)),
  ]);
  const previous = await db
    .select({ n: count() })
    .from(s.orders)
    .where(and(eq(s.orders.phone, order.phone), ne(s.orders.id, id)));
  return { order, items, events, previousOrders: previous[0]?.n ?? 0 };
}

export async function dashboardStats() {
  const now = new Date();
  const cairoMidnight = new Date(now.toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
  cairoMidnight.setHours(0, 0, 0, 0);
  const offset = now.getTime() - new Date(now.toLocaleString("en-US", { timeZone: "Africa/Cairo" })).getTime();
  const todayStart = new Date(cairoMidnight.getTime() + offset);
  const d30 = new Date(todayStart.getTime() - 29 * 86400_000);
  const d14 = new Date(todayStart.getTime() - 13 * 86400_000);

  const live = ne(s.orders.status, "cancelled");
  const [[today], [month], [pending], [toShip], recent, lowStock, daily, top] = await Promise.all([
    db.select({ n: count(), revenue: sum(s.orders.total) }).from(s.orders).where(and(gte(s.orders.createdAt, todayStart), live)),
    db.select({ n: count(), revenue: sum(s.orders.total) }).from(s.orders).where(and(gte(s.orders.createdAt, d30), live)),
    db.select({ n: count() }).from(s.orders).where(eq(s.orders.status, "pending")),
    db.select({ n: count() }).from(s.orders).where(eq(s.orders.status, "confirmed")),
    db.select().from(s.orders).orderBy(desc(s.orders.createdAt), desc(s.orders.id)).limit(6),
    db
      .select({ id: s.variants.id, productId: s.products.id, name: s.products.nameEn, sizeMl: s.variants.sizeMl, stock: s.variants.stock })
      .from(s.variants)
      .innerJoin(s.products, eq(s.products.id, s.variants.productId))
      .where(and(sql`${s.variants.stock} <= 5`, eq(s.products.status, "active")))
      .orderBy(s.variants.stock),
    db
      .select({
        day: sql<string>`strftime('%Y-%m-%d', ${s.orders.createdAt}, 'unixepoch', '+2 hours')`,
        n: count(),
        revenue: sum(s.orders.total),
      })
      .from(s.orders)
      .where(and(gte(s.orders.createdAt, d14), live))
      .groupBy(sql`1`),
    db
      .select({ name: s.orderItems.name, qty: sum(s.orderItems.quantity) })
      .from(s.orderItems)
      .innerJoin(s.orders, eq(s.orders.id, s.orderItems.orderId))
      .where(and(gte(s.orders.createdAt, d30), live))
      .groupBy(s.orderItems.name)
      .orderBy(desc(sum(s.orderItems.quantity)))
      .limit(5),
  ]);

  const days: { day: string; n: number; revenue: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(todayStart.getTime() - i * 86400_000 + 12 * 3600_000);
    const key = d.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
    const hit = daily.find((x) => x.day === key);
    days.push({ day: key, n: hit?.n ?? 0, revenue: Number(hit?.revenue ?? 0) });
  }

  return {
    today: { n: today.n, revenue: Number(today.revenue ?? 0) },
    month: { n: month.n, revenue: Number(month.revenue ?? 0) },
    pending: pending.n,
    toShip: toShip.n,
    recent,
    lowStock,
    days,
    top: top.map((t) => ({ name: t.name, qty: Number(t.qty ?? 0) })),
  };
}

/* ───────────── Customers, coupons, reviews, messages ───────────── */

export async function inboxCounts() {
  const [m, r] = await Promise.all([
    db.select({ n: count() }).from(s.messages).where(eq(s.messages.status, "new")).get(),
    db.select({ n: count() }).from(s.reviews).where(eq(s.reviews.status, "pending")).get(),
  ]);
  return { messages: m?.n ?? 0, reviews: r?.n ?? 0 };
}

/** Everyone who ordered or signed up, grouped by phone. Accounts and guest checkouts merge. */
export async function listCustomers(q = "") {
  const orderAgg = await db
    .select({
      phone: s.orders.phone,
      name: sql<string>`max(${s.orders.customerName})`,
      governorate: sql<string>`max(${s.orders.governorate})`,
      orders: count(),
      spent: sql<number>`coalesce(sum(case when ${s.orders.status} in ('cancelled','returned') then 0 else ${s.orders.total} end), 0)`,
      delivered: sql<number>`sum(case when ${s.orders.status} = 'delivered' then 1 else 0 end)`,
      last: sql<number>`max(${s.orders.createdAt})`,
    })
    .from(s.orders)
    .groupBy(s.orders.phone);
  const accounts = await db
    .select({ id: s.customers.id, name: s.customers.name, phone: s.customers.phone, email: s.customers.email, governorate: s.customers.governorate, createdAt: s.customers.createdAt })
    .from(s.customers);

  type Row = { phone: string; name: string; email: string; governorate: string; account: boolean; orders: number; delivered: number; spent: number; last: Date | null };
  const map = new Map<string, Row>();
  for (const a of accounts)
    map.set(a.phone, { phone: a.phone, name: a.name, email: a.email, governorate: a.governorate, account: true, orders: 0, delivered: 0, spent: 0, last: a.createdAt });
  for (const o of orderAgg) {
    const prev = map.get(o.phone);
    const last = o.last ? new Date(Number(o.last) * 1000) : null;
    map.set(o.phone, {
      phone: o.phone,
      name: prev?.name || o.name,
      email: prev?.email ?? "",
      governorate: prev?.governorate || o.governorate,
      account: !!prev?.account,
      orders: o.orders,
      delivered: Number(o.delivered) || 0,
      spent: Number(o.spent) || 0,
      last: last && (!prev?.last || last > prev.last) ? last : (prev?.last ?? last),
    });
  }
  const needle = q.trim().toLowerCase();
  return [...map.values()]
    .filter((r) => !needle || `${r.name} ${r.phone} ${r.email}`.toLowerCase().includes(needle))
    .sort((a, b) => (b.last?.getTime() ?? 0) - (a.last?.getTime() ?? 0));
}

export async function listReviews(status: "pending" | "approved" | "hidden" | "all") {
  const rows = await db
    .select({ r: s.reviews, productName: s.products.nameEn, slug: s.products.slug })
    .from(s.reviews)
    .innerJoin(s.products, eq(s.products.id, s.reviews.productId))
    .where(status === "all" ? undefined : eq(s.reviews.status, status))
    .orderBy(desc(s.reviews.createdAt))
    .limit(200);
  return rows;
}

export async function listMessages(status: "new" | "read" | "archived" | "inbox") {
  return db
    .select()
    .from(s.messages)
    .where(status === "inbox" ? ne(s.messages.status, "archived") : eq(s.messages.status, status))
    .orderBy(desc(s.messages.createdAt))
    .limit(200);
}
