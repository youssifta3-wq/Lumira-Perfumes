import Link from "next/link";
import { listReviews } from "@/lib/admin-data";
import { PageHeader } from "@/components/admin/ui";
import { Stars } from "@/components/store/Stars";
import { setReviewStatus } from "@/app/admin/extra-actions";
import { formatDate } from "@/lib/format";
import { ConfirmButton } from "@/components/admin/ConfirmButton";

export const metadata = { title: "Reviews" };

const TABS = ["pending", "approved", "hidden", "all"] as const;

export default async function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  const sp = await searchParams;
  const tab = (TABS as readonly string[]).includes(String(sp.status)) ? (sp.status as (typeof TABS)[number]) : "pending";
  const rows = await listReviews(tab);

  return (
    <>
      <PageHeader eyebrow="Nothing shows on the store until you approve it" title="Reviews" />
      <div className="mb-6 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/reviews?status=${t}`} className={`rounded-full px-3.5 py-1.5 text-sm capitalize transition-colors ${tab === t ? "bg-ink text-bg" : "border border-line hover:border-line-strong"}`}>
            {t}
          </Link>
        ))}
      </div>
      <ul className="flex flex-col gap-3">
        {rows.length === 0 && <li className="rounded-xl border border-line px-5 py-16 text-center text-muted">{tab === "pending" ? "You're all caught up." : "No reviews here."}</li>}
        {rows.map(({ r, productName, slug }) => (
          <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-line bg-surface/60 p-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <Stars value={r.rating} className="text-accent" />
              <span className="font-medium">{r.name}</span>
              {r.verified && <span className="rounded-full bg-emerald-400/15 px-2 text-[0.75rem] text-emerald-700 dark:text-emerald-300">Verified buyer</span>}
              <a href={`/en/product/${slug}#reviews`} target="_blank" rel="noreferrer" className="text-muted hover:text-accent">{productName} ↗</a>
              <span className="ms-auto text-muted">{formatDate(r.createdAt)}</span>
            </div>
            <p className="whitespace-pre-line text-ink-2" dir="auto">{r.body}</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["approved", "Approve"],
                  ["hidden", "Hide"],
                  ["pending", "Back to pending"],
                  ["delete", "Delete"],
                ] as const
              )
                .filter(([st]) => st !== r.status)
                .map(([st, label]) => (
                  <form key={st} action={setReviewStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value={st} />
                    {st === "delete" ? (
                      <ConfirmButton message="Permanently delete this review?" confirmLabel="Yes, delete" cancelLabel="Keep" compact>
                        {label}
                      </ConfirmButton>
                    ) : (
                      <button className={`h-9 rounded-full px-4 text-sm ${st === "approved" ? "bg-ink text-bg hover:bg-accent hover:text-on-accent" : "border border-line hover:border-ink"}`}>
                        {label}
                      </button>
                    )}
                  </form>
                ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
