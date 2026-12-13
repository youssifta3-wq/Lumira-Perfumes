"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import { useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { QtyStepper } from "./QtyStepper";
import { CashIcon } from "./CartDrawer";
import { WishButton } from "./WishButton";

export type ProductViewData = {
  id: number;
  slug: string;
  name: string;
  nameEn: string;
  nameAr: string;
  tagline: string;
  family: string;
  description: string;
  liquidColor: string;
  notes: { top: string[]; heart: string[]; base: string[] };
  images: { url: string; alt: string }[];
  variants: {
    id: number;
    sizeMl: number;
    price: number;
    compareAtPrice: number | null;
    stock: number;
  }[];
  eta: string;
};

export function ProductGallery({ p }: { p: ProductViewData }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const img = p.images[active] ?? p.images[0];

  return (
    <div className="flex flex-col gap-4 md:sticky md:top-24">
      <div
        className="relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-[2px] bg-bg-2"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({
            x: ((e.clientX - r.left) / r.width) * 100,
            y: ((e.clientY - r.top) / r.height) * 100,
          });
        }}
        onPointerLeave={() => setZoom(null)}
      >
        <AnimatePresence initial={false}>
          {img && (
            <motion.div
              key={img.url}
              className="absolute inset-0"
              initial={{ clipPath: "inset(0 0 100% 0)" }}
              animate={{ clipPath: "inset(0 0 0% 0)" }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
            >
              <Image
                src={img.url}
                alt={img.alt}
                fill
                priority
                sizes="(min-width: 768px) 55vw, 100vw"
                className="object-cover transition-transform duration-500 ease-out"
                style={
                  zoom
                    ? {
                        transform: "scale(1.6)",
                        transformOrigin: `${zoom.x}% ${zoom.y}%`,
                      }
                    : undefined
                }
              />
            </motion.div>
          )}
        </AnimatePresence>
        {p.images.length > 1 && (
          <span className="absolute end-4 bottom-4 rounded-full bg-bg/80 px-3 py-1 text-sm tabular-nums backdrop-blur-md">
            {active + 1} / {p.images.length}
          </span>
        )}
      </div>
      {p.images.length > 1 && (
        <div className="grid grid-cols-5 gap-3">
          {p.images.map((im, i) => (
            <button
              key={im.url}
              type="button"
              onClick={() => setActive(i)}
              className={`relative aspect-[4/5] overflow-hidden rounded-[2px] bg-bg-2 transition-opacity ${
                i === active
                  ? "ring-1 ring-ink ring-offset-2 ring-offset-bg"
                  : "opacity-60 hover:opacity-100"
              }`}
              aria-label={im.alt || `${i + 1}`}
            >
              <Image
                src={im.url}
                alt=""
                fill
                sizes="120px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductBuy({ p }: { p: ProductViewData }) {
  const { locale, t } = useLocale();
  const add = useCart((s) => s.add);
  const firstAvailable = p.variants.find((v) => v.stock > 0) ?? p.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const v = p.variants.find((x) => x.id === variantId) ?? firstAvailable;
  const soldOut = !v || v.stock <= 0;

  const onAdd = () => {
    if (!v || soldOut) return;
    add(
      {
        variantId: v.id,
        productId: p.id,
        slug: p.slug,
        nameEn: p.nameEn,
        nameAr: p.nameAr,
        sizeMl: v.sizeMl,
        price: v.price,
        image: p.images[0]?.url ?? "",
        liquidColor: p.liquidColor,
        maxStock: v.stock,
      },
      qty,
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-baseline gap-3">
        <span className="text-[2.1rem] font-light tabular-nums">
          {v ? formatPrice(v.price, locale) : "—"}
        </span>
        {v?.compareAtPrice && v.compareAtPrice > v.price && (
          <span className="text-lg text-muted line-through tabular-nums">
            {formatPrice(v.compareAtPrice, locale)}
          </span>
        )}
      </div>

      {p.variants.length > 0 && (
        <fieldset>
          <legend className="eyebrow mb-4">{t.product.size}</legend>
          <div className="flex flex-wrap gap-3">
            {p.variants.map((x) => {
              const selected = x.id === v?.id;
              const out = x.stock <= 0;
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => {
                    setVariantId(x.id);
                    setQty(1);
                  }}
                  aria-pressed={selected}
                  className={`relative flex min-w-[8.5rem] flex-col items-start rounded-[2px] border px-5 py-3 text-start transition-all duration-300 ${
                    selected
                      ? "border-ink bg-ink text-bg"
                      : "border-line-strong hover:border-ink"
                  } ${out ? "opacity-50" : ""}`}
                >
                  <span className="text-2xl leading-none font-light">
                    {x.sizeMl}
                    <span className="ms-1 text-base">{t.ml}</span>
                  </span>
                  <span
                    className={`mt-1 text-sm tabular-nums ${selected ? "opacity-70" : "text-muted"}`}
                  >
                    {out ? t.product.soldOut : formatPrice(x.price, locale)}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <QtyStepper
          value={qty}
          onChange={(q) => setQty(Math.max(1, q))}
          max={Math.max(1, Math.min(10, v?.stock ?? 1))}
        />
        <button
          type="button"
          onClick={onAdd}
          disabled={soldOut}
          className="btn btn-primary min-w-[12rem] flex-1"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={justAdded ? "added" : soldOut ? "out" : "add"}
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {soldOut
                ? t.product.soldOut
                : justAdded
                  ? `✓ ${t.product.added}`
                  : t.product.add}
            </motion.span>
          </AnimatePresence>
        </button>
        <WishButton
          id={p.id}
          slug={p.slug}
          className="grid size-[3.25rem] shrink-0 place-items-center rounded-full border border-line-strong text-ink hover:border-ink hover:text-accent"
        />
      </div>

      <div className="flex flex-col gap-3 text-[0.98rem]">
        {!soldOut && v && (
          <p className="flex items-center gap-3 text-ink-2">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            {v.stock <= 5 ? t.product.lowStock(v.stock) : t.product.inStock}
          </p>
        )}
        <p className="flex items-center gap-3 text-ink-2">
          <CashIcon className="size-5" /> {t.checkout.codBody}
        </p>
      </div>
    </div>
  );
}

export function NotesPyramid({ notes }: { notes: ProductViewData["notes"] }) {
  const { t } = useLocale();
  const rows = [
    { k: t.product.top, hint: t.product.topHint, v: notes.top, w: "w-[82%] sm:w-[66%]" },
    {
      k: t.product.heart,
      hint: t.product.heartHint,
      v: notes.heart,
      w: "w-[92%] sm:w-[83%]",
    },
    { k: t.product.base, hint: t.product.baseHint, v: notes.base, w: "w-full" },
  ];
  return (
    <div className="flex flex-col items-center gap-2">
      {rows.map((r, i) => (
        <motion.div
          key={r.k}
          initial={{ opacity: 0, scaleX: 0.85 }}
          whileInView={{ opacity: 1, scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
          className={`${r.w} flex flex-col items-center gap-1 border border-line-strong px-4 py-5 text-center ${
            i === 0 ? "rounded-t-[999px] pt-8" : ""
          }`}
        >
          <span className="eyebrow">
            {r.k} ·{" "}
            <span className="text-muted normal-case tracking-normal">
              {r.hint}
            </span>
          </span>
          <span className="font-display text-2xl">
            {r.v.join(" · ") || "—"}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

export function Accordion({
  items,
}: {
  items: { title: string; body: string }[];
}) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((it, i) => (
        <div key={it.title}>
          <button
            type="button"
            className="flex w-full items-center justify-between py-5 text-start"
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
          >
            <span className="font-display text-2xl">{it.title}</span>
            <span className="relative size-3">
              <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
              <span
                className={`absolute inset-y-0 left-1/2 w-px bg-current transition-transform duration-500 ${open === i ? "scale-y-0" : ""}`}
              />
            </span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <p className="max-w-prose pb-6 text-lg whitespace-pre-line text-muted">
                  {it.body}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
