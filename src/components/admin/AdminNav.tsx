"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { logout } from "@/app/admin/actions";
import { AdminThemeToggle } from "./AdminThemeToggle";

const NAV = [
  {
    href: "/admin",
    label: "Overview",
    icon: "M3 12h7V3H3v9Zm0 9h7v-6H3v6Zm11 0h7v-9h-7v9Zm0-18v6h7V3h-7Z",
  },
  {
    href: "/admin/orders",
    label: "Orders",
    icon: "M5 7h14l-1 13H6L5 7Zm4 0V5.5a3 3 0 0 1 6 0V7",
  },
  {
    href: "/admin/products",
    label: "Products",
    icon: "M9 3h6v3H9zM7 6h10v2a3 3 0 0 1 1 2.2V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-8.8A3 3 0 0 1 7 8V6Z",
  },
  {
    href: "/admin/customers",
    label: "Customers",
    icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14.5a7 7 0 0 1 4 6.5",
  },
  {
    href: "/admin/coupons",
    label: "Discount codes",
    icon: "M3 7.5V4h3.5L20 17.5 17.5 20 4 6.5M7 7l.01 0M14 4h6v6",
  },
  {
    href: "/admin/reviews",
    label: "Reviews",
    icon: "M12 2c.8 5.6 2.4 7.2 8 8-5.6.8-7.2 2.4-8 8-.8-5.6-2.4-7.2-8-8 5.6-.8 7.2-2.4 8-8Z",
  },
  {
    href: "/admin/messages",
    label: "Messages",
    icon: "M3 5h18v12H8l-5 4V5Z",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-2-1.2L14.5 3h-4l-.4 2.6a7.3 7.3 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.3 7.3 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  },
];

export function AdminNav({
  email,
  pending,
  reviews = 0,
  messages = 0,
}: {
  email: string;
  pending: number;
  reviews?: number;
  messages?: number;
}) {
  const badge: Record<string, number> = { "/admin/orders": pending, "/admin/reviews": reviews, "/admin/messages": messages };
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <>
      <div className="flex h-16 items-center justify-between border-b border-line px-5 md:hidden print:hidden">
        <Link href="/admin">
          <Wordmark className="h-7 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="text-sm tracking-widest uppercase"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <div
        className={`${open ? "block" : "hidden"} border-e border-line bg-bg-2/40 md:block print:hidden`}
      >
        <aside className="sticky top-0 flex h-auto flex-col px-4 py-6 md:h-dvh">
          <Link
            href="/admin"
            className="mb-10 hidden items-end gap-2 px-3 md:flex"
          >
            <Wordmark className="h-8 w-auto" />
            <span className="pb-0.5 text-xs tracking-[0.25em] text-muted uppercase">
              Admin
            </span>
          </Link>
          <nav className="flex flex-col gap-1">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[1.02rem] transition-colors ${
                  isActive(n.href)
                    ? "bg-ink text-bg"
                    : "text-ink-2 hover:bg-line"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-[18px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                >
                  <path d={n.icon} />
                </svg>
                <span className="flex-1">{n.label}</span>
                {(badge[n.href] ?? 0) > 0 && (
                  <span className="rounded-full bg-accent px-2 text-xs leading-5 text-on-accent tabular-nums">
                    {badge[n.href]}
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-3 border-t border-line px-3 pt-5 text-sm">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between text-ink-2 hover:text-accent"
            >
              View store <span aria-hidden>↗</span>
            </a>
            <div className="flex items-center justify-between">
              <span className="truncate text-muted" title={email}>
                {email}
              </span>
              <AdminThemeToggle />
            </div>
            <form action={logout}>
              <button className="text-muted hover:text-accent">Sign out</button>
            </form>
          </div>
        </aside>
      </div>
    </>
  );
}
