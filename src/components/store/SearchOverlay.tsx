"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import type { ProductCardData } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";

let cache: { lang: string; data: ProductCardData[] } | null = null;

export function useCatalog() {
  const { locale } = useLocale();
  const [data, setData] = useState<ProductCardData[] | null>(cache?.lang === locale ? cache.data : null);
  useEffect(() => {
    if (cache?.lang === locale) return;
    let alive = true;
    fetch(`/api/catalog?lang=${locale}`)
      .then((r) => r.json())
      .then((d: ProductCardData[]) => {
        cache = { lang: locale, data: d };
        if (alive) setData(d);
      })
      .catch(() => alive && setData([]));
    return () => {
      alive = false;
    };
  }, [locale]);
  return data;
}

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const catalog = useCatalog();

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => input.current?.focus(), 80);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!catalog) return [];
    if (!terms.length) return catalog.slice(0, 4);
    return catalog.filter((c) => terms.every((term) => c.searchText.includes(term))).slice(0, 6);
  }, [q, catalog]);

  const suggestions = useMemo(() => [...new Set((catalog ?? []).flatMap((c) => c.families))].slice(0, 5), [catalog]);

  const go = () => {
    onClose();
    router.push(`/${locale}/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[70] bg-teal/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.search.open}
            className="fixed inset-x-0 top-0 z-[71] max-h-[90dvh] overflow-y-auto bg-bg shadow-2xl"
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="mx-auto max-w-[1100px] px-5 pt-8 pb-12 md:px-10">
              <div className="flex items-center gap-4 border-b border-line-strong pb-4">
                <SearchIcon className="size-6 text-muted" />
                <input
                  ref={input}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && go()}
                  placeholder={t.search.placeholder}
                  className="font-display min-w-0 flex-1 bg-transparent text-3xl outline-none placeholder:text-muted/60 md:text-5xl"
                />
                <button type="button" onClick={onClose} className="eyebrow !text-ink hover:!text-accent">
                  {t.nav.close}
                </button>
              </div>
              {!q && suggestions.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <span className="me-2 text-sm text-muted">{t.search.popular}</span>
                  {suggestions.map((s) => (
                    <button key={s} type="button" onClick={() => setQ(s)} className="h-9 rounded-full border border-line-strong px-4 text-sm hover:border-ink">
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-8">
                {catalog === null ? (
                  <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="aspect-[4/5] animate-pulse rounded-[2px] bg-bg-2" />
                    ))}
                  </div>
                ) : results.length === 0 ? (
                  <p className="py-10 text-lg text-muted">{t.search.noResults}</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-5 md:grid-cols-4">
                    {results.map((c) => (
                      <li key={c.id}>
                        <Link href={`/${locale}/product/${c.slug}`} onClick={onClose} className="group block">
                          <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-bg-2">
                            <Image src={c.image} alt="" fill sizes="25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                          </div>
                          <p className="font-display mt-3 text-xl">{c.name}</p>
                          <p className="text-sm text-muted">
                            {c.family} · {formatPrice(c.fromPrice, locale)}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {q && results.length > 0 && (
                <button type="button" onClick={go} className="btn btn-ghost mt-10">
                  {t.search.seeAll}
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function SearchIcon({ className = "size-[19px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}
