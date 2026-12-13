import Link from "next/link";
import { dashboardStats, inboxCounts } from "@/lib/admin-data";
import { Card, PageHeader, StatusBadge, egp } from "@/components/admin/ui";
import { formatDate } from "@/lib/format";
import { governorateName } from "@/lib/governorates";

export const metadata = { title: "Overview" };

export default async function Dashboard() {
  const [st, inbox] = await Promise.all([dashboardStats(), inboxCounts()]);
  const max = Math.max(1, ...st.days.map((d) => d.revenue));
  const greeting = (() => {
    const h = Number(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo", hour: "numeric", hourCycle: "h23" })) % 24;
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  })();

  return (
    <>
      <PageHeader eyebrow={greeting} title="Overview" />

      {st.pending > 0 && (
        <Link
          href="/admin/orders?status=pending"
          className="mb-8 flex items-center justify-between rounded-xl border border-accent/40 bg-accent/10 px-5 py-4 transition-colors hover:bg-accent/15"
        >
          <span>
            <strong className="font-normal text-accent">{st.pending} new {st.pending === 1 ? "order" : "orders"}</strong> waiting for a confirmation call.
          </span>
          <span aria-hidden>→</span>
        </Link>
      )}

      {(inbox.messages > 0 || inbox.reviews > 0) && (
        <div className="mb-8 flex flex-wrap gap-3 text-sm">
          {inbox.messages > 0 && (
            <Link href="/admin/messages?status=new" className="rounded-full border border-line px-4 py-2 hover:border-ink">
              {inbox.messages} unread {inbox.messages === 1 ? "message" : "messages"} →
            </Link>
          )}
          {inbox.reviews > 0 && (
            <Link href="/admin/reviews" className="rounded-full border border-line px-4 py-2 hover:border-ink">
              {inbox.reviews} {inbox.reviews === 1 ? "review" : "reviews"} to approve →
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Orders today" value={String(st.today.n)} sub={egp(st.today.revenue)} />
        <Kpi label="To confirm" value={String(st.pending)} sub="New orders" href="/admin/orders?status=pending" />
        <Kpi label="To ship" value={String(st.toShip)} sub="Confirmed, not shipped" href="/admin/orders?status=confirmed" />
        <Kpi label="Last 30 days" value={egp(st.month.revenue)} sub={`${st.month.n} orders, cancellations & returns excluded`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Sales, last 14 days">
          <div className="flex h-56 items-end gap-1.5 px-5 pt-6 pb-2">
            {st.days.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="w-full rounded-t-[3px] bg-accent/70 transition-colors group-hover:bg-accent"
                  style={{ height: `${Math.max(2, (d.revenue / max) * 100)}%` }}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-xs whitespace-nowrap text-bg group-hover:block">
                  {new Date(d.day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })} · {d.n} orders · {egp(d.revenue)}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between px-5 pb-4 text-xs text-muted">
            <span>{new Date(st.days[0].day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</span>
            <span>Today</span>
          </div>
        </Card>

        <Card title="Best sellers, 30 days">
          {st.top.length === 0 ? (
            <p className="px-5 py-8 text-muted">No sales yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {st.top.map((t) => (
                <li key={t.name} className="flex items-center justify-between px-5 py-3.5">
                  <span>{t.name}</span>
                  <span className="text-muted tabular-nums">{t.qty} sold</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Latest orders" action={<Link href="/admin/orders" className="text-sm text-muted hover:text-accent">All orders →</Link>}>
          {st.recent.length === 0 ? (
            <p className="px-5 py-8 text-muted">Orders will appear here as soon as customers check out.</p>
          ) : (
            <ul className="divide-y divide-line">
              {st.recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 transition-colors hover:bg-line/50 sm:grid-cols-[7rem_1fr_auto_auto]">
                    <span className="font-medium tracking-wide tabular-nums">{o.code}</span>
                    <span className="truncate text-ink-2">
                      {o.customerName} <span className="text-muted">· {governorateName(o.governorate, "en")}</span>
                    </span>
                    <StatusBadge status={o.status} />
                    <span className="text-end tabular-nums">{egp(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Low stock" action={<Link href="/admin/products" className="text-sm text-muted hover:text-accent">Products →</Link>}>
          {st.lowStock.length === 0 ? (
            <p className="px-5 py-8 text-muted">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-line">
              {st.lowStock.map((v) => (
                <li key={v.id}>
                  <Link href={`/admin/products/${v.productId}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-line/50">
                    <span>
                      {v.name} <span className="text-muted">· {v.sizeMl} ml</span>
                    </span>
                    <span className={`tabular-nums ${v.stock === 0 ? "text-rose-500" : "text-amber-500"}`}>
                      {v.stock === 0 ? "Sold out" : `${v.stock} left`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <p className="mt-8 text-xs text-muted">Times are Cairo time. Updated {formatDate(new Date())}.</p>
    </>
  );
}

function Kpi({ label, value, sub, href }: { label: string; value: string; sub: string; href?: string }) {
  const body = (
    <div className="h-full rounded-xl border border-line bg-surface/60 p-5 transition-colors hover:border-line-strong">
      <p className="text-[0.78rem] tracking-[0.2em] text-muted uppercase">{label}</p>
      <p className="mt-3 text-4xl font-light tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted">{sub}</p>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
