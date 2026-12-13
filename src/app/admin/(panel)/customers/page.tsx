import Link from "next/link";
import { listCustomers } from "@/lib/admin-data";
import { PageHeader, egp } from "@/components/admin/ui";
import { formatDate } from "@/lib/format";
import { governorateName } from "@/lib/governorates";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const rows = await listCustomers(q);
  const accounts = rows.filter((r) => r.account).length;
  const repeat = rows.filter((r) => r.orders > 1).length;

  return (
    <>
      <PageHeader
        eyebrow={`${rows.length} people · ${accounts} with accounts · ${repeat} repeat`}
        title="Customers"
        actions={
          <form className="w-full sm:w-72">
            <input name="q" defaultValue={q} placeholder="Search name, phone, email" className="h-10 w-full rounded-full border border-line bg-transparent px-4 text-[0.95rem] outline-none focus:border-accent" />
          </form>
        }
      />
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[760px] text-left text-[0.97rem]">
          <thead className="border-b border-line bg-bg-2/40 text-[0.75rem] tracking-[0.18em] text-muted uppercase">
            <tr>
              <th className="px-5 py-3 font-normal">Customer</th>
              <th className="px-5 py-3 font-normal">Where</th>
              <th className="px-5 py-3 font-normal">Type</th>
              <th className="px-5 py-3 text-right font-normal">Orders</th>
              <th className="px-5 py-3 text-right font-normal">Spent</th>
              <th className="px-5 py-3 text-right font-normal">Last seen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center text-muted">{q ? "Nobody matches." : "No customers yet."}</td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.phone} className="transition-colors hover:bg-line/40">
                <td className="px-5 py-3.5">
                  {r.name}
                  <div className="text-sm text-muted tabular-nums">
                    <a href={`tel:${r.phone}`} className="hover:text-accent">{r.phone}</a>
                    {r.email && <> · {r.email}</>}
                  </div>
                </td>
                <td className="px-5 py-3.5">{r.governorate ? governorateName(r.governorate, "en") : "—"}</td>
                <td className="px-5 py-3.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-[0.8rem] ring-1 ring-inset ${r.account ? "bg-emerald-400/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300" : "ring-line-strong text-muted"}`}>
                    {r.account ? "Account" : "Guest"}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right tabular-nums">
                  {r.orders > 0 ? (
                    <Link href={`/admin/orders?q=${encodeURIComponent(r.phone)}`} className="hover:text-accent">
                      {r.orders}
                      {r.delivered > 0 && <span className="text-muted"> ({r.delivered} delivered)</span>}
                    </Link>
                  ) : (
                    "0"
                  )}
                </td>
                <td className="px-5 py-3.5 text-right tabular-nums">{egp(r.spent)}</td>
                <td className="px-5 py-3.5 text-right text-sm text-muted">{r.last ? formatDate(r.last, "en", false) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
