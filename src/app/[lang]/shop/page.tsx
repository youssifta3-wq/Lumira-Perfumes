import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ShopBrowser } from "@/components/store/ShopBrowser";
import { Reveal, RiseText } from "@/components/store/Reveal";
import { CashIcon } from "@/components/store/CartDrawer";
import { getActiveProducts, getRatings } from "@/lib/catalog";
import { getDict, isLocale } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { toCard } from "@/lib/view-models";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/shop">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "المجموعة" : "Shop" };
}

export default async function Shop({ params }: PageProps<"/[lang]/shop">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const [products, settings, ratings] = await Promise.all([getActiveProducts(), getSettings(), getRatings()]);
  const cards = products.map((p) => toCard(p, lang, ratings.get(p.id)));
  const eta = lang === "ar" ? settings.shipping.etaAr : settings.shipping.etaEn;
  const caiRate = settings.shipping.rates.CAI ?? settings.shipping.default;
  const gzRate = settings.shipping.rates.GZ ?? settings.shipping.default;
  const otherRates = Object.entries(settings.shipping.rates)
    .filter(([code]) => code !== "CAI" && code !== "GZ")
    .map(([, fee]) => fee);
  const otherMin = Math.min(settings.shipping.default, ...otherRates);
  const shippingSummary =
    lang === "ar"
      ? caiRate === gzRate
        ? `القاهرة والجيزة ${formatPrice(caiRate, lang)}، وباقي المحافظات ابتداءً من ${formatPrice(otherMin, lang)}.`
        : `القاهرة ${formatPrice(caiRate, lang)}، الجيزة ${formatPrice(gzRate, lang)}، وباقي المحافظات ابتداءً من ${formatPrice(otherMin, lang)}.`
      : caiRate === gzRate
        ? `Cairo and Giza ${formatPrice(caiRate, lang)}, other governorates from ${formatPrice(otherMin, lang)}.`
        : `Cairo ${formatPrice(caiRate, lang)}, Giza ${formatPrice(gzRate, lang)}, other governorates from ${formatPrice(otherMin, lang)}.`;

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-10">
      <header className="grid gap-8 pt-16 pb-10 md:grid-cols-[1.3fr_1fr] md:items-end md:pt-24">
        <h1 className="font-display text-[clamp(3.4rem,9vw,9rem)] leading-[0.9]">
          <RiseText text={t.shop.title} />
        </h1>
        <Reveal delay={0.2}>
          <p className="max-w-md text-lg text-muted md:ms-auto">{t.shop.body}</p>
        </Reveal>
      </header>

      <Suspense fallback={<div className="h-96" />}>
        <ShopBrowser cards={cards} />
      </Suspense>

      <section id="delivery" className="mt-32 grid gap-8 border-t border-line pt-14 md:grid-cols-3">
        <div>
          <CashIcon className="mb-5 size-8 text-accent" />
          <h2 className="font-display text-3xl">{t.checkout.cod}</h2>
          <p className="mt-3 text-muted">{t.checkout.codBody}</p>
        </div>
        <div>
          <h2 className="font-display mt-[3.25rem] text-3xl">{t.product.delivery}</h2>
          <p className="mt-3 text-muted">{t.product.deliveryBody(eta)}</p>
        </div>
        <div>
          <h2 className="font-display mt-[3.25rem] text-3xl">{t.cart.shipping}</h2>
          <p className="mt-3 text-muted">
            {shippingSummary}
            {settings.shipping.freeOver > 0 &&
              (lang === "ar"
                ? ` شحن مجاني فوق ${formatPrice(settings.shipping.freeOver, lang)}.`
                : ` Free over ${formatPrice(settings.shipping.freeOver, lang)}.`)}
          </p>
        </div>
      </section>
    </div>
  );
}
