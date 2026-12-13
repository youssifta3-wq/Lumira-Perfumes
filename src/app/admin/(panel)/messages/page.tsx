import Link from "next/link";
import { listMessages } from "@/lib/admin-data";
import { PageHeader } from "@/components/admin/ui";
import { setMessageStatus } from "@/app/admin/extra-actions";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Messages" };

const TABS = [
  ["inbox", "Inbox"],
  ["new", "Unread"],
  ["archived", "Archived"],
] as const;
const TOPIC: Record<string, string> = { general: "General", order: "About an order", wholesale: "Wholesale / gifting", other: "Other" };

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.status) ? (sp.status as (typeof TABS)[number][0]) : "inbox";
  const rows = await listMessages(tab);

  return (
    <>
      <PageHeader eyebrow="From the contact form" title="Messages" />
      <div className="mb-6 flex flex-wrap gap-1.5">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/admin/messages?status=${k}`} className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${tab === k ? "bg-ink text-bg" : "border border-line hover:border-line-strong"}`}>
            {label}
          </Link>
        ))}
      </div>
      <ul className="flex flex-col gap-3">
        {rows.length === 0 && <li className="rounded-xl border border-line px-5 py-16 text-center text-muted">No messages.</li>}
        {rows.map((m) => {
          const wa = m.phone ? `https://wa.me/${m.phone.replace(/\D/g, "").replace(/^0/, "20")}` : null;
          return (
            <li key={m.id} className={`flex flex-col gap-3 rounded-xl border p-5 ${m.status === "new" ? "border-accent/50 bg-accent/5" : "border-line bg-surface/60"}`}>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                {m.status === "new" && <span className="size-2 rounded-full bg-accent" aria-label="Unread" />}
                <span className="text-base font-medium">{m.name}</span>
                <span className="rounded-full border border-line px-2 text-[0.75rem] text-muted">{TOPIC[m.topic] ?? m.topic}</span>
                <span className="ms-auto text-muted">{formatDate(m.createdAt)}</span>
              </div>
              <p className="whitespace-pre-line text-ink-2" dir="auto">{m.body}</p>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {wa && <a href={wa} target="_blank" className="h-9 rounded-full bg-ink px-4 leading-9 text-bg hover:bg-accent hover:text-on-accent">WhatsApp {m.phone}</a>}
                {m.phone && <a href={`tel:${m.phone}`} className="h-9 rounded-full border border-line px-4 leading-9 hover:border-ink">Call</a>}
                {m.email && <a href={`mailto:${m.email}`} className="h-9 rounded-full border border-line px-4 leading-9 hover:border-ink">{m.email}</a>}
                {(
                  [
                    ["read", "Mark read"],
                    ["new", "Mark unread"],
                    ["archived", "Archive"],
                  ] as const
                )
                  .filter(([st]) => st !== m.status && !(st === "new" && m.status === "archived"))
                  .map(([st, label]) => (
                    <form key={st} action={setMessageStatus}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="status" value={st} />
                      <button className="h-9 rounded-full border border-line px-4 hover:border-ink">{label}</button>
                    </form>
                  ))}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
