"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import { cartSubtotal, useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { QtyStepper } from "./QtyStepper";

export function CartDrawer({ freeOver }: { freeOver: number }) {
  const { locale, t } = useLocale();
  const { lines, open, setOpen, setQty, remove } = useCart();
  const subtotal = cartSubtotal(lines);
  const rtl = locale === "ar";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, setOpen]);

  const progress = freeOver > 0 ? Math.min(1, subtotal / freeOver) : 1;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[60] bg-teal/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t.cart.title}
            className="fixed inset-y-0 end-0 z-[61] flex w-full max-w-[460px] flex-col bg-bg shadow-2xl"
            initial={{ x: rtl ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: rtl ? "-100%" : "100%" }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <h2 className="font-display text-3xl">{t.cart.title}</h2>
              <button type="button" onClick={() => setOpen(false)} className="eyebrow !text-ink hover:!text-accent">
                {t.nav.close}
              </button>
            </div>

            {freeOver > 0 && lines.length > 0 && (
              <div className="border-b border-line px-6 py-4">
                <p className="text-sm text-muted">
                  {subtotal >= freeOver
                    ? t.cart.freeShippingReached
                    : t.cart.freeShippingLeft(formatPrice(freeOver - subtotal, locale))}
                </p>
                <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-line">
                  <motion.div
                    className="h-full origin-[0%] rounded-full bg-accent rtl:origin-[100%]"
                    animate={{ scaleX: progress }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6">
              {lines.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
                  <p className="font-display text-2xl text-muted">{t.cart.empty}</p>
                  <Link href={`/${locale}/shop`} onClick={() => setOpen(false)} className="btn btn-primary">
                    {t.cart.emptyCta}
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <motion.li
                        key={l.variantId}
                        layout
                        exit={{ opacity: 0, height: 0 }}
                        className="flex gap-4 py-5"
                      >
                        <Link
                          href={`/${locale}/product/${l.slug}`}
                          onClick={() => setOpen(false)}
                          className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-sm bg-bg-2"
                        >
                          <Image src={l.image} alt="" fill sizes="96px" className="object-cover" />
                        </Link>
                        <div className="flex flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display text-xl leading-tight">{locale === "ar" ? l.nameAr : l.nameEn}</p>
                              <p className="text-sm text-muted">
                                {l.sizeMl} {t.ml}
                              </p>
                            </div>
                            <p className="tabular-nums">{formatPrice(l.price * l.quantity, locale)}</p>
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-3">
                            <QtyStepper value={l.quantity} max={Math.min(10, l.maxStock)} onChange={(q) => setQty(l.variantId, q)} small />
                            <button type="button" onClick={() => remove(l.variantId)} className="link-underline text-sm text-muted">
                              {t.cart.remove}
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {lines.length > 0 && (
              <div className="border-t border-line px-6 py-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-muted">{t.cart.subtotal}</span>
                  <span className="text-2xl font-light tabular-nums">{formatPrice(subtotal, locale)}</span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {t.cart.shipping}: {t.cart.shippingAtCheckout}
                </p>
                <Link
                  href={`/${locale}/checkout`}
                  onClick={() => setOpen(false)}
                  className="btn btn-primary mt-5 w-full"
                >
                  {t.cart.checkout}
                </Link>
                <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted">
                  <CashIcon /> {t.checkout.cod}
                </p>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function CashIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <rect x="2.5" y="6" width="19" height="12" rx="1.5" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 9.5v5M18 9.5v5" />
    </svg>
  );
}
