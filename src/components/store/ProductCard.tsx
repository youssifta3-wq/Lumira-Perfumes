"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/components/Providers";
import { formatPrice } from "@/lib/format";
import type { ProductCardData } from "@/lib/catalog";
import { Arrow } from "./Hero";
import { WishButton } from "./WishButton";
import { Stars } from "./Stars";

export function ProductCard({ p, index = 0, priority = false }: { p: ProductCardData; index?: number; priority?: boolean }) {
  const { locale, t } = useLocale();
  return (
    <Link href={`/${locale}/product/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-bg-2">
        <Image
          src={p.image}
          alt={p.name}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-[1.6s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
        />
        {p.hoverImage && (
          <Image
            src={p.hoverImage}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
          />
        )}
        <span className="absolute start-3.5 top-3.5 rounded-full bg-teal/70 px-2.5 py-0.5 text-xs tracking-[0.18em] text-cream tabular-nums backdrop-blur-sm">
          {String(index + 1).padStart(2, "0")}
        </span>
        <WishButton id={p.id} slug={p.slug} className="absolute end-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-bg/80 text-ink backdrop-blur-md hover:text-accent" />
        {p.soldOut && (
          <span className="absolute end-16 top-4 rounded-full bg-bg/85 px-3 py-1 text-xs tracking-widest uppercase backdrop-blur">
            {t.shop.soldOut}
          </span>
        )}
        <span
          className="absolute inset-x-4 bottom-4 flex h-12 translate-y-3 items-center justify-between rounded-full bg-bg/85 px-5 opacity-0 backdrop-blur-md transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <span className="text-sm tracking-[0.2em] uppercase [html[lang=ar]_&]:tracking-normal">{t.shop.view}</span>
          <Arrow />
        </span>
      </div>
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-[1.9rem] leading-tight">{p.name}</h3>
          <p className="mt-1 text-[0.95rem] text-muted">{p.family}</p>
          {p.reviewCount > 0 && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              <Stars value={p.rating} className="text-accent" /> <span className="tabular-nums">({p.reviewCount})</span>
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-2">
          <span className="size-2.5 rounded-full" style={{ background: p.liquidColor }} aria-hidden />
          <span className="tabular-nums">
            <span className="text-sm text-muted">{t.shop.from} </span>
            {formatPrice(p.fromPrice, locale)}
          </span>
        </div>
      </div>
    </Link>
  );
}
