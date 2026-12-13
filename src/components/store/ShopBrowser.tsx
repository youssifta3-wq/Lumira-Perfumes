"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import type { ProductCardData } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { ProductCard } from "./ProductCard";

type Sort = "featured" | "priceAsc" | "priceDesc" | "new" | "rating";

export function ShopBrowser({ cards }: { cards: ProductCardData[] }) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);

  const q = sp.get("q") ?? "";
  const fam = sp.getAll("family");
  const size = sp.getAll("size").map(Number);
  const max = Number(sp.get("max") ?? 0) || 0;
  const stock = sp.get("stock") === "1";
  const sort = (sp.get("sort") as Sort) ?? "featured";

  const families = useMemo(() => [...new Set(cards.flatMap((c) => c.families))].sort(), [cards]);
  const sizes = useMemo(() => [...new Set(cards.flatMap((c) => c.sizes))].sort((a, b) => a - b), [cards]);
  const priceCaps = useMemo(() => {
    const prices = cards.map((c) => c.fromPrice).filter(Boolean);
    if (!prices.length) return [];
    const hi = Math.max(...prices);
    const steps = [1000, 1500, 2000, 3000, 5000].filter((s) => s < hi);
    return steps.slice(-3);
  }, [cards]);

  const set = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    mut(p);
    const s = p.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };
  const toggleMulti = (key: string, val: string) =>
    set((p) => {
      const cur = p.getAll(key);
      p.delete(key);
      (cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val]).forEach((v) => p.append(key, v));
    });

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = cards.filter(
      (c) =>
        terms.every((term) => c.searchText.includes(term)) &&
        (fam.length === 0 || c.families.some((f) => fam.includes(f))) &&
        (size.length === 0 || c.sizes.some((s) => size.includes(s))) &&
        (!max || c.fromPrice <= max) &&
        (!stock || !c.soldOut),
    );
    const by: Record<Sort, (a: ProductCardData, b: ProductCardData) => number> = {
      featured: (a, b) => a.sortOrder - b.sortOrder,
      priceAsc: (a, b) => a.fromPrice - b.fromPrice,
      priceDesc: (a, b) => b.fromPrice - a.fromPrice,
      new: (a, b) => b.createdAt - a.createdAt,
      rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    };
    return [...list].sort(by[sort] ?? by.featured);
  }, [cards, q, fam, size, max, stock, sort]);

  const activeCount = fam.length + size.length + (max ? 1 : 0) + (stock ? 1 : 0) + (q ? 1 : 0);

  const chip = (on: boolean) =>
    `h-10 rounded-full border px-4 text-[0.95rem] transition-colors ${on ? "border-ink bg-ink text-bg" : "border-line-strong hover:border-ink"}`;

  return (
    <>
      <div className="sticky top-[4.5rem] z-20 -mx-5 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg/85 px-5 py-4 backdrop-blur-xl md:-mx-10 md:px-10">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setOpen((o) => !o)} className={chip(open || activeCount > 0)} aria-expanded={open}>
            {t.filters.filter}
            {activeCount > 0 && <span className="ms-2 tabular-nums">· {activeCount}</span>}
          </button>
          <span className="text-muted">{t.filters.results(results.length)}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="search"
              defaultValue={q}
              key={q}
              placeholder={t.search.placeholder}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const v = (e.target as HTMLInputElement).value.trim();
                  set((p) => (v ? p.set("q", v) : p.delete("q")));
                }
              }}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v !== q) set((p) => (v ? p.set("q", v) : p.delete("q")));
              }}
              className="h-10 w-44 rounded-full border border-line-strong bg-transparent px-4 text-[0.95rem] outline-none focus:border-accent sm:w-64"
              aria-label={t.search.open}
            />
          </div>
          <label className="flex items-center gap-2">
            <span className="sr-only">{t.filters.sort}</span>
            <select
              value={sort}
              onChange={(e) => set((p) => (e.target.value === "featured" ? p.delete("sort") : p.set("sort", e.target.value)))}
              className="h-10 rounded-full border border-line-strong bg-transparent px-4 text-[0.95rem] outline-none focus:border-accent"
            >
              <option value="featured">{t.filters.sortFeatured}</option>
              <option value="priceAsc">{t.filters.sortPriceAsc}</option>
              <option value="priceDesc">{t.filters.sortPriceDesc}</option>
              <option value="new">{t.filters.sortNew}</option>
              <option value="rating">{t.filters.sortRating}</option>
            </select>
          </label>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-b border-line"
          >
            <div className="grid gap-8 py-8 md:grid-cols-4">
              {families.length > 0 && (
                <Group title={t.filters.family}>
                  {families.map((f) => (
                    <button key={f} type="button" className={chip(fam.includes(f))} onClick={() => toggleMulti("family", f)}>
                      {f}
                    </button>
                  ))}
                </Group>
              )}
              {sizes.length > 0 && (
                <Group title={t.filters.size}>
                  {sizes.map((s) => (
                    <button key={s} type="button" className={chip(size.includes(s))} onClick={() => toggleMulti("size", String(s))}>
                      {s} {t.ml}
                    </button>
                  ))}
                </Group>
              )}
              {priceCaps.length > 0 && (
                <Group title={t.filters.price}>
                  <button type="button" className={chip(!max)} onClick={() => set((p) => p.delete("max"))}>
                    {t.filters.any}
                  </button>
                  {priceCaps.map((c) => (
                    <button key={c} type="button" className={chip(max === c)} onClick={() => set((p) => p.set("max", String(c)))}>
                      {t.filters.upTo(formatPrice(c, locale))}
                    </button>
                  ))}
                </Group>
              )}
              <Group title={t.filters.availability}>
                <button type="button" className={chip(stock)} onClick={() => set((p) => (stock ? p.delete("stock") : p.set("stock", "1")))}>
                  {t.filters.inStock}
                </button>
                {activeCount > 0 && (
                  <button type="button" className="link-underline h-10 px-2 text-muted" onClick={() => router.replace(pathname, { scroll: false })}>
                    {t.filters.clear}
                  </button>
                )}
              </Group>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {results.length === 0 ? (
        <div className="flex flex-col items-center gap-6 py-28 text-center">
          <p className="font-display text-3xl text-muted">{cards.length ? t.filters.noMatch : t.shop.empty}</p>
          {activeCount > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => router.replace(pathname, { scroll: false })}>
              {t.filters.clear}
            </button>
          )}
        </div>
      ) : (
        <motion.div layout className="grid gap-x-6 gap-y-16 pt-12 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {results.map((c, i) => (
              <motion.div
                key={c.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <ProductCard p={c} index={cards.indexOf(c)} priority={i < 3} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-4">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
