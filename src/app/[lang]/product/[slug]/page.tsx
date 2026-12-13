import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Accordion, NotesPyramid, ProductBuy, ProductGallery, type ProductViewData } from "@/components/store/ProductView";
import { ProductCard } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";
import { getActiveProducts, getApprovedReviews, getProductBySlug, getRatingDistribution, getRatings } from "@/lib/catalog";
import { ProductReviews } from "@/components/store/ProductReviews";
import { Stars } from "@/components/store/Stars";
import { getDict, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { toCard } from "@/lib/view-models";
import { formatPrice, safeJsonLd, siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/product/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const p = await getProductBySlug(slug);
  if (!p) return {};
  return {
    title: pick(p, "name", lang),
    description: pick(p, "tagline", lang),
    openGraph: { images: p.images[0] ? [p.images[0].url] : [] },
    alternates: { languages: { en: `/en/product/${slug}`, ar: `/ar/product/${slug}` } },
  };
}

export default async function ProductPage({ params }: PageProps<"/[lang]/product/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const t = getDict(locale);
  const [p, all, settings] = await Promise.all([getProductBySlug(slug), getActiveProducts(), getSettings()]);
  if (!p) notFound();
  const [reviews, ratings, distribution] = await Promise.all([
    getApprovedReviews(p.id),
    getRatings(),
    getRatingDistribution(p.id),
  ]);
  const rating = ratings.get(p.id);

  const eta = locale === "ar" ? settings.shipping.etaAr : settings.shipping.etaEn;
  const data: ProductViewData = {
    id: p.id,
    slug: p.slug,
    name: pick(p, "name", locale),
    nameEn: p.nameEn,
    nameAr: p.nameAr,
    tagline: pick(p, "tagline", locale),
    family: pick(p, "family", locale),
    description: pick(p, "description", locale),
    liquidColor: p.liquidColor,
    notes: locale === "ar" ? p.notesAr : p.notesEn,
    images: p.images.map((i) => ({ url: i.url, alt: locale === "ar" ? i.altAr : i.altEn })),
    variants: p.variants.map((v) => ({ id: v.id, sizeMl: v.sizeMl, price: v.price, compareAtPrice: v.compareAtPrice, stock: v.stock })),
    eta,
  };
  const related = all.filter((x) => x.id !== p.id).slice(0, 3);

  const origin = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: data.name,
    description: data.description,
    image: data.images.map((i) => (i.url.startsWith("http") ? i.url : `${origin}${i.url}`)),
    brand: { "@type": "Brand", name: "Lumira" },
    ...(rating && rating.count > 0
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: rating.avg.toFixed(1), reviewCount: rating.count },
          review: reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
            reviewBody: r.body,
          })),
        }
      : {}),
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      price: v.price,
      priceCurrency: "EGP",
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <div className="mx-auto max-w-[1440px] px-5 pt-6 md:px-10">
        <nav className="mb-8 flex gap-2 text-sm text-muted" aria-label={t.nav.breadcrumb}>
          <Link href={`/${locale}`} className="link-underline">{t.nav.home}</Link>
          <span>/</span>
          <Link href={`/${locale}/shop`} className="link-underline">{t.nav.shop}</Link>
          <span>/</span>
          <span className="text-ink">{data.name}</span>
        </nav>

        <div className="grid gap-10 md:grid-cols-[1.15fr_1fr] md:gap-16 lg:gap-24">
          <ProductGallery p={data} />

          <div className="flex flex-col gap-10 md:pt-6">
            <header className="flex flex-col gap-4">
              <p className="eyebrow flex items-center gap-3">
                <span className="size-2.5 rounded-full" style={{ background: data.liquidColor }} />
                {data.family}
              </p>
              <h1 className="font-display text-[clamp(3rem,6vw,5.6rem)] leading-[0.95] [html[lang=ar]_&]:leading-[1.3]">{data.name}</h1>
              <p className="font-display text-2xl text-ink-2">{data.tagline}</p>
              {rating && rating.count > 0 && (
                <a href="#reviews" className="flex items-center gap-2 text-sm text-muted hover:text-ink">
                  <Stars value={rating.avg} className="text-accent" />
                  <span className="tabular-nums">{rating.avg.toFixed(1)}</span>
                  <span>· {t.reviews.basedOn(rating.count)}</span>
                </a>
              )}
            </header>

            <ProductBuy p={data} />

            <section className="flex flex-col gap-6">
              <h2 className="eyebrow">{t.product.notes}</h2>
              <NotesPyramid notes={data.notes} />
            </section>

            <Accordion
              items={[
                { title: t.product.description, body: data.description },
                { title: t.product.delivery, body: t.product.deliveryBody(eta) + (settings.shipping.freeOver ? `\n${locale === "ar" ? "شحن مجاني للطلبات فوق" : "Free shipping over"} ${formatPrice(settings.shipping.freeOver, locale)}.` : "") },
                { title: t.product.care, body: t.product.careBody },
              ]}
            />
          </div>
        </div>
      </div>

      <ProductReviews
        productId={p.id}
        avg={rating?.avg ?? 0}
        count={rating?.count ?? 0}
        distribution={distribution}
        reviews={reviews.map((r) => ({ id: r.id, name: r.name, rating: r.rating, body: r.body, verified: r.verified, createdAt: r.createdAt.toISOString() }))}
      />

      {related.length > 0 && (
        <section className="mx-auto mt-32 max-w-[1440px] px-5 md:px-10">
          <h2 className="font-display mb-12 text-[clamp(2.2rem,4vw,3.6rem)]">{t.product.related}</h2>
          <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r, i) => (
              <Reveal key={r.id} delay={i * 0.1}>
                <ProductCard p={toCard(r, locale, ratings.get(r.id))} index={all.indexOf(r)} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
