import Link from "next/link";
import { listOrders, statusCounts } from "@/lib/admin-data";
import { PageHeader, StatusBadge, egp } from "@/components/admin/ui";
import { ORDER_STATUSES, type OrderStatus } from "@/db/schema";
import { STATUS_LABEL } from "@/lib/order-flow";
import { formatDate } from "@/lib/format";
import { governorateName } from "@/lib/governorates";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const sp = await searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(String(sp.status)) ? (sp.status as OrderStatus) : "all";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ rows, total, pages }, counts] = await Promise.all([listOrders({ status, q, page }), statusCounts()]);

  const qs = (over: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const merged = { status: status === "all" ? undefined : status, q: q || undefined, page: page > 1 ? page : undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "") p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : "";
  };

  return (
    <>
      <PageHeader
        eyebrow={`${total} ${total === 1 ? "order" : "orders"}`}
        title="Orders"
        actions={
          <a
            href={`/admin/export/orders${status === "all" ? "" : `?status=${status}`}`}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-5 text-sm hover:border-ink"
          >
            Export CSV
          </a>
        }
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {(["all", ...ORDER_STATUSES] as const).map((st) => (
            <Link
              key={st}
              href={`/admin/orders${qs({ status: st === "all" ? undefined : st, page: undefined })}`}
              className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                status === st ? "bg-ink text-bg" : "border border-line hover:border-line-strong"
              }`}
            >
              {st === "all" ? "All" : STATUS_LABEL[st]}
              <span className="ms-1.5 opacity-60 tabular-nums">{counts[st] ?? 0}</span>
            </Link>
          ))}
        </div>
        <form className="w-full sm:w-72">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search code, name, phone, city"
            className="h-10 w-full rounded-full border border-line bg-transparent px-4 text-[0.95rem] outline-none focus:border-accent"
          />
        </form>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[760px] text-left text-[0.97rem]">
          <thead className="border-b border-line bg-bg-2/40 text-[0.75rem] tracking-[0.18em] text-muted uppercase">
            <tr>
              <th className="px-5 py-3 font-normal">Order</th>
              <th className="px-5 py-3 font-normal">Customer</th>
              <th className="px-5 py-3 font-normal">Where</th>
              <th className="px-5 py-3 font-normal">Status</th>
              <th className="px-5 py-3 text-right font-normal">Items</th>
              <th className="px-5 py-3 text-right font-normal">Total (COD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center text-muted">
                  {q || status !== "all" ? "No orders match." : "No orders yet. They'll show up here the moment someone checks out."}
                </td>
              </tr>
            )}
            {rows.map((o) => (
              <tr key={o.id} className="group relative transition-colors hover:bg-line/40">
                <td className="px-5 py-3.5">
                  <Link href={`/admin/orders/${o.id}`} className="font-medium tracking-wide tabular-nums after:absolute after:inset-0">
                    {o.code}
                  </Link>
                  <div className="text-sm text-muted">{formatDate(o.createdAt)}</div>
                </td>
                <td className="px-5 py-3.5">
                  {o.customerName}
                  <div className="text-sm text-muted tabular-nums">{o.phone}</div>
                </td>
                <td className="px-5 py-3.5">
                  {governorateName(o.governorate, "en")}
                  <div className="text-sm text-muted">{o.city}</div>
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-5 py-3.5 text-right tabular-nums">{o.itemCount}</td>
                <td className="px-5 py-3.5 text-right tabular-nums">{egp(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm">
          <span className="text-muted">
            Page {page} of {pages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={`/admin/orders${qs({ page: page - 1 })}`} className="rounded-full border border-line px-4 py-1.5 hover:border-ink">
                ← Newer
              </Link>
            )}
            {page < pages && (
              <Link href={`/admin/orders${qs({ page: page + 1 })}`} className="rounded-full border border-line px-4 py-1.5 hover:border-ink">
                Older →
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
