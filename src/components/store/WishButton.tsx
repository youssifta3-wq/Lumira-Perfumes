"use client";

import { motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import { useWishlist } from "@/lib/wishlist-store";
import { useHydrated } from "@/lib/use-hydrated";

export function WishButton({ id, slug, className = "", withLabel = false }: { id: number; slug: string; className?: string; withLabel?: boolean }) {
  const { t } = useLocale();
  const hydrated = useHydrated();
  const on = useWishlist((s) => s.items.some((i) => i.id === id)) && hydrated;
  const toggle = useWishlist((s) => s.toggle);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle({ id, slug });
      }}
      aria-pressed={on}
      aria-label={on ? t.wishlist.remove : t.wishlist.add}
      title={on ? t.wishlist.remove : t.wishlist.add}
      className={`inline-flex items-center gap-2 transition-colors ${className}`}
    >
      <motion.svg
        viewBox="0 0 24 24"
        className="size-5"
        animate={on ? { scale: [1, 1.3, 1] } : { scale: 1 }}
        transition={{ duration: 0.4 }}
        fill={on ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.4"
        aria-hidden
      >
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </motion.svg>
      {withLabel && <span>{on ? t.wishlist.remove : t.wishlist.add}</span>}
    </button>
  );
}
