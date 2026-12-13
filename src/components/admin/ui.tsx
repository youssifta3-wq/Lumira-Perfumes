import Link from "next/link";
import type { OrderStatus } from "@/db/schema";
import { STATUS_LABEL } from "@/lib/order-flow";

export function PageHeader({ title, eyebrow, actions, plain }: { title: string; eyebrow?: string; actions?: React.ReactNode; plain?: boolean }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className={plain ? "text-4xl font-light tracking-wide tabular-nums" : "font-display text-5xl leading-none"}>{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface/60 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          {title && <h2 className="text-[0.78rem] tracking-[0.2em] text-muted uppercase">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-amber-400/15 text-amber-600 dark:text-amber-300 ring-amber-500/30",
  confirmed: "bg-sky-400/15 text-sky-700 dark:text-sky-300 ring-sky-500/30",
  shipped: "bg-violet-400/15 text-violet-700 dark:text-violet-300 ring-violet-500/30",
  delivered: "bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30",
  cancelled: "bg-zinc-400/15 text-zinc-600 dark:text-zinc-300 ring-zinc-500/30",
  returned: "bg-rose-400/15 text-rose-700 dark:text-rose-300 ring-rose-500/30",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.8rem] ring-1 ring-inset ${STATUS_STYLE[status]}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ProductStatusBadge({ status }: { status: "active" | "draft" | "archived" }) {
  const style = {
    active: "bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30",
    draft: "bg-amber-400/15 text-amber-700 dark:text-amber-300 ring-amber-500/30",
    archived: "bg-zinc-400/15 text-zinc-600 dark:text-zinc-300 ring-zinc-500/30",
  }[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.8rem] capitalize ring-1 ring-inset ${style}`}>{status === "active" ? "Live" : status}</span>
  );
}

export function AdminButton({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "ghost";
}) {
  return (
    <Link
      href={href}
      className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm transition-colors ${
        variant === "primary" ? "bg-ink text-bg hover:bg-accent hover:text-on-accent" : "border border-line-strong hover:border-ink"
      }`}
    >
      {children}
    </Link>
  );
}

export const egp = (n: number) => `EGP ${new Intl.NumberFormat("en-EG").format(n)}`;
