"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useActionForm } from "@/lib/use-action-form";
import { motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import { checkCoupon, placeOrder, type CheckoutState } from "@/app/[lang]/checkout/actions";
import { cartSubtotal, useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { GOVERNORATES } from "@/lib/governorates";
import type { ShippingSettings } from "@/lib/settings-defaults";
import { useHydrated } from "@/lib/use-hydrated";
import { CashIcon } from "./CartDrawer";

type Prefill = { name: string; phone: string; email: string; governorate: string; city: string; address: string } | null;
type AppliedCoupon = { code: string; discount: number; freeShipping: boolean; type: "percent" | "fixed"; value: number };

export function CheckoutForm({ shipping, customer }: { shipping: ShippingSettings; customer: Prefill }) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const hydrated = useHydrated();
  const { lines, replace, clear } = useCart();
  const [gov, setGov] = useState(customer?.governorate ?? "");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponErr, setCouponErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [state, onSubmit, pending] = useActionForm<CheckoutState>(placeOrder, null);

  const subtotal = cartSubtotal(lines);
  // Re-derive the discount from the current bag so it stays right if quantities change.
  const discount = coupon ? (coupon.type === "percent" ? Math.floor((subtotal * coupon.value) / 100) : Math.min(subtotal, coupon.value)) : 0;
  const baseFee = !gov ? null : shipping.freeOver > 0 && subtotal >= shipping.freeOver ? 0 : (shipping.rates[gov] ?? shipping.default);
  const fee = coupon?.freeShipping && baseFee !== null ? 0 : baseFee;
  const total = Math.max(0, subtotal - discount) + (fee ?? 0);

  const couponMsg = (e: string, min?: number) =>
    e === "minSubtotal" ? t.coupon.errors.minSubtotal(formatPrice(min ?? 0, locale)) : t.coupon.errors[e as Exclude<keyof typeof t.coupon.errors, "minSubtotal">];

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    setChecking(true);
    setCouponErr(null);
    const r = await checkCoupon(couponInput, subtotal);
    setChecking(false);
    if (r.ok) {
      setCoupon({ code: r.code, discount: r.discount, freeShipping: r.freeShipping, type: r.type, value: r.value });
      setCouponInput("");
    } else setCouponErr(couponMsg(r.error, r.minSubtotal));
  };

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      clear();
      router.replace(`/${locale}/order/${state.code}?k=${state.token}`);
    } else if (state.error === "stock" && state.stock) {
      const stock = state.stock;
      replace(
        lines
          .map((l) => ({ ...l, maxStock: stock[l.variantId] ?? 0, quantity: Math.min(l.quantity, stock[l.variantId] ?? 0) }))
          .filter((l) => l.quantity > 0),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const fe = state && !state.ok ? state.fieldErrors ?? {} : {};
  const err =
    state && !state.ok && state.error
      ? state.error === "coupon" && state.couponError
        ? couponMsg(state.couponError)
        : t.checkout.errors[state.error]
      : null;

  if (hydrated && lines.length === 0 && !(state && state.ok)) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-8 px-5 text-center">
        <h1 className="font-display text-5xl">{t.cart.empty}</h1>
        <Link href={`/${locale}/shop`} className="btn btn-primary">
          {t.cart.emptyCta}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 pt-12 md:px-10 md:pt-16">
      <h1 className="font-display mb-12 text-[clamp(3rem,6vw,5.5rem)] leading-none">{t.checkout.title}</h1>
      <form onSubmit={onSubmit} className="grid gap-14 lg:grid-cols-[1.25fr_1fr] lg:gap-20" noValidate>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="lines" value={JSON.stringify(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })))} />
        <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <input type="hidden" name="coupon" value={coupon?.code ?? ""} />

        <div className="flex flex-col gap-14">
          <Section n="01" title={t.checkout.contact}>
            <Field label={t.checkout.name} error={fe.name && t.checkout.errors.name}>
              <input defaultValue={customer?.name} name="name" autoComplete="name" required className="field" aria-invalid={!!fe.name} />
            </Field>
            <div className="grid gap-8 sm:grid-cols-2">
              <Field label={t.checkout.phone} error={fe.phone && t.checkout.errors.phone}>
                <input defaultValue={customer?.phone} name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder={t.checkout.phonePlaceholder} required className="field text-start rtl:text-right" aria-invalid={!!fe.phone} />
              </Field>
              <Field label={t.checkout.altPhone} error={fe.altPhone && t.checkout.errors.phone}>
                <input name="altPhone" type="tel" inputMode="tel" dir="ltr" className="field rtl:text-right" aria-invalid={!!fe.altPhone} />
              </Field>
            </div>
            <Field label={t.checkout.email} error={fe.email && t.checkout.errors.email}>
              <input defaultValue={customer?.email} name="email" type="email" autoComplete="email" dir="ltr" className="field rtl:text-right" aria-invalid={!!fe.email} />
            </Field>
          </Section>

          <Section n="02" title={t.checkout.delivery}>
            <div className="grid gap-8 sm:grid-cols-2">
              <Field label={t.checkout.governorate} error={fe.governorate && t.checkout.errors.governorate}>
                <select name="governorate" required className="field" value={gov} onChange={(e) => setGov(e.target.value)} aria-invalid={!!fe.governorate}>
                  <option value="" disabled>
                    {t.checkout.choose}
                  </option>
                  {GOVERNORATES.map((g) => (
                    <option key={g.code} value={g.code}>
                      {g[locale]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t.checkout.city} error={fe.city && t.checkout.errors.city}>
                <input defaultValue={customer?.city} name="city" autoComplete="address-level2" required className="field" aria-invalid={!!fe.city} />
              </Field>
            </div>
            <Field label={t.checkout.address} error={fe.address && t.checkout.errors.address}>
              <input defaultValue={customer?.address} name="address" autoComplete="street-address" required className="field" aria-invalid={!!fe.address} />
            </Field>
            <Field label={t.checkout.notes}>
              <textarea name="notes" rows={2} className="field resize-none" maxLength={500} />
            </Field>
          </Section>

          <Section n="03" title={t.checkout.payment}>
            <label className="flex items-start gap-4 rounded-[2px] border border-ink p-5">
              <input type="radio" name="payment" value="cod" defaultChecked className="mt-1.5 accent-[var(--ink)]" />
              <span className="flex-1">
                <span className="flex items-center justify-between gap-3">
                  <span className="font-display text-2xl">{t.checkout.cod}</span>
                  <CashIcon className="size-6 text-accent" />
                </span>
                <span className="mt-1 block text-muted">{t.checkout.codBody}</span>
              </span>
            </label>
          </Section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[2px] bg-surface p-6 md:p-8">
            <h2 className="eyebrow mb-6">{t.checkout.summary}</h2>
            <ul className="flex flex-col gap-5">
              {hydrated &&
                lines.map((l) => (
                  <li key={l.variantId} className="flex items-center gap-4">
                    <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-[2px] bg-bg-2">
                      <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />
                      <span className="absolute end-1 top-1 grid size-5 place-items-center rounded-full bg-ink text-[0.7rem] text-bg">{l.quantity}</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-display text-xl leading-tight">{locale === "ar" ? l.nameAr : l.nameEn}</p>
                      <p className="text-sm text-muted">
                        {l.sizeMl} {t.ml}
                      </p>
                    </div>
                    <span className="tabular-nums">{formatPrice(l.price * l.quantity, locale)}</span>
                  </li>
                ))}
            </ul>
            <div className="mt-8 border-t border-line pt-6">
              {coupon ? (
                <div className="flex items-center justify-between rounded-full border border-emerald-600/40 bg-emerald-600/10 px-4 py-2 text-sm">
                  <span>✓ {t.coupon.applied(coupon.code)}{coupon.freeShipping ? ` · ${t.coupon.freeShipping}` : ""}</span>
                  <button type="button" onClick={() => setCoupon(null)} className="link-underline text-muted">
                    {t.coupon.remove}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        applyCoupon();
                      }
                    }}
                    placeholder={t.coupon.label}
                    aria-label={t.coupon.label}
                    dir="ltr"
                    className="h-11 min-w-0 flex-1 rounded-full border border-line-strong bg-transparent px-4 tracking-wider uppercase outline-none placeholder:normal-case placeholder:tracking-normal focus:border-accent rtl:text-right"
                  />
                  <button type="button" onClick={applyCoupon} disabled={checking || !couponInput.trim()} className="h-11 rounded-full border border-ink px-5 text-sm transition-colors hover:bg-ink hover:text-bg disabled:opacity-40">
                    {checking ? "…" : t.coupon.apply}
                  </button>
                </div>
              )}
              {couponErr && <p className="mt-2 text-sm text-[#c2553f]">{couponErr}</p>}
            </div>
            <dl className="mt-6 flex flex-col gap-3 border-t border-line pt-6">
              <Row k={t.cart.subtotal} v={hydrated ? formatPrice(subtotal, locale) : "—"} />
              {coupon && (
                <div className="flex items-baseline justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>
                    {t.coupon.discount} · <span dir="ltr">{coupon.code}</span>
                  </dt>
                  <dd className="tabular-nums">−{formatPrice(discount, locale)}</dd>
                </div>
              )}
              <Row k={t.cart.shipping} v={fee === null ? t.cart.shippingAtCheckout : fee === 0 ? t.cart.free : formatPrice(fee, locale)} muted={fee === null} />
              <div className="mt-2 flex items-baseline justify-between border-t border-line pt-5">
                <dt className="font-display text-2xl">{t.cart.total}</dt>
                <dd className="text-3xl font-light tabular-nums">{hydrated ? formatPrice(total, locale) : "—"}</dd>
              </div>
            </dl>
            {err && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-6 rounded-[2px] border border-[#c2553f]/40 bg-[#c2553f]/10 p-4 text-[0.95rem]" role="alert">
                {err}
              </motion.p>
            )}
            <button type="submit" disabled={pending || !hydrated || lines.length === 0} className="btn btn-primary mt-8 w-full">
              {pending ? t.checkout.placing : `${t.checkout.place} · ${hydrated ? formatPrice(total, locale) : ""}`}
            </button>
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
              <CashIcon /> {t.checkout.cod}
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-8">
      <legend className="mb-8 flex w-full items-baseline gap-4 border-b border-line pb-4">
        <span className="font-display text-lg text-accent">{n}</span>
        <span className="font-display text-3xl">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

function Field({ label, error, children }: { label: string; error?: string | false; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm text-muted">{label}</span>
      {children}
      {error && (
        <span className="mt-2 block text-sm text-[#c2553f]" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

function Row({ k, v, muted }: { k: string; v: string; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-muted">{k}</dt>
      <dd className={`tabular-nums ${muted ? "text-sm text-muted" : ""}`}>{v}</dd>
    </div>
  );
}
