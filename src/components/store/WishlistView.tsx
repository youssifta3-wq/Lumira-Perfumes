"use client";

import Link from "next/link";
import { useLocale } from "@/components/Providers";
import { useWishlist } from "@/lib/wishlist-store";
import { useHydrated } from "@/lib/use-hydrated";
import { ProductCard } from "./ProductCard";
import { useCatalog } from "./SearchOverlay";

export function WishlistView() {
  const { locale, t } = useLocale();
  const hydrated = useHydrated();
  const items = useWishlist((s) => s.items);
  const catalog = useCatalog();
  const saved = hydrated && catalog ? catalog.filter((c) => items.some((i) => i.id === c.id)) : null;

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-16 md:px-10 md:pt-24">
      <header className="mb-12 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-10">
        <h1 className="font-display text-[clamp(3rem,8vw,7rem)] leading-[0.9]">{t.wishlist.title}</h1>
        {saved && saved.length > 0 && <p className="text-muted">{t.wishlist.count(saved.length)}</p>}
      </header>
      {saved === null ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-[2px] bg-bg-2" />
          ))}
        </div>
      ) : saved.length === 0 ? (
        <div className="flex flex-col items-center gap-8 py-24 text-center">
          <svg viewBox="0 0 24 24" className="size-12 text-accent" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
          </svg>
          <p className="max-w-md text-lg text-muted">{t.wishlist.empty}</p>
          <Link href={`/${locale}/shop`} className="btn btn-primary">
            {t.cart.emptyCta}
          </Link>
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((c) => (
            <ProductCard key={c.id} p={c} index={catalog!.indexOf(c)} />
          ))}
        </div>
      )}
    </div>
  );
}
