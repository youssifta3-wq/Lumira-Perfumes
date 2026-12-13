import { desc } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { Card, PageHeader, egp } from "@/components/admin/ui";
import { CouponForm, CouponRowEditor, type CouponInit } from "@/components/admin/CouponForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteCoupon, toggleCoupon } from "@/app/admin/extra-actions";

export const metadata = { title: "Discount codes" };

const day = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d) : "";

export default async function CouponsPage() {
  await requireAdmin();
  const rows = await db.select().from(s.coupons).orderBy(desc(s.coupons.createdAt));
  const now = new Date();

  return (
    <>
      <PageHeader eyebrow="Customers type these at checkout" title="Discount codes" />
      <Card title="New code" className="mb-8">
        <div className="p-5">
          <CouponForm />
        </div>
      </Card>

      <ul className="flex flex-col gap-3">
        {rows.length === 0 && <li className="rounded-xl border border-line px-5 py-16 text-center text-muted">No codes yet.</li>}
        {rows.map((c) => {
          const expired = c.endsAt && c.endsAt < now;
          const upcoming = c.startsAt && c.startsAt > now;
          const usedUp = c.usageLimit != null && c.usedCount >= c.usageLimit;
          const state = !c.active ? "Off" : expired ? "Expired" : usedUp ? "Used up" : upcoming ? "Scheduled" : "Live";
          const init: CouponInit = { ...c, startsAt: day(c.startsAt), endsAt: day(c.endsAt) };
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-line bg-surface/60 p-5">
              <div className="min-w-40">
                <div className="font-medium tracking-[0.12em]">{c.code}</div>
                {c.note && <div className="text-sm text-muted">{c.note}</div>}
              </div>
              <div className="text-sm">
                {c.value > 0 && (c.type === "percent" ? `${c.value}% off` : `${egp(c.value)} off`)}
                {c.value > 0 && c.freeShipping && " + "}
                {c.freeShipping && "free shipping"}
                {c.minSubtotal > 0 && <span className="text-muted"> · min {egp(c.minSubtotal)}</span>}
                {c.onePerCustomer && <span className="text-muted"> · once each</span>}
              </div>
              <div className="text-sm tabular-nums text-muted">
                Used {c.usedCount}
                {c.usageLimit != null && ` / ${c.usageLimit}`}
                {(c.startsAt || c.endsAt) && ` · ${day(c.startsAt) || "now"} → ${day(c.endsAt) || "open"}`}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[0.8rem] ring-1 ring-inset ${
                  state === "Live" ? "bg-emerald-400/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300" : "text-muted ring-line-strong"
                }`}
              >
                {state}
              </span>
              <div className="ms-auto flex flex-wrap items-center gap-2">
                <form action={toggleCoupon}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="h-9 rounded-full border border-line px-4 text-sm hover:border-ink">{c.active ? "Turn off" : "Turn on"}</button>
                </form>
                <form action={deleteCoupon}>
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton message={`Delete ${c.code}?`}>Delete</ConfirmButton>
                </form>
                <CouponRowEditor c={init} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
