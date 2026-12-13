import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Hero } from "@/components/store/Hero";
import { ProductCard } from "@/components/store/ProductCard";
import { Reveal, RiseText } from "@/components/store/Reveal";
import { Symbol } from "@/components/brand/Symbol";
import { CashIcon } from "@/components/store/CartDrawer";
import { getActiveProducts, getRatings } from "@/lib/catalog";
import { getDict, isLocale, pick } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { whatsappUrl } from "@/lib/format";
import { toCard } from "@/lib/view-models";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const [products, ratings, settings] = await Promise.all([getActiveProducts(), getRatings(), getSettings()]);
  const cards = products.map((p) => toCard(p, lang, ratings.get(p.id)));
  const featuredProducts = products.filter((p) => p.featured);
  const heroProducts = featuredProducts.length ? featuredProducts : products;
  const scents = heroProducts.map((p) => ({
    slug: p.slug,
    name: pick(p, "name", lang),
    nameEn: p.nameEn,
    tagline: pick(p, "tagline", lang),
    color: p.liquidColor,
    image: p.images[0]?.url ?? "/products/amber-studio.webp",
    detail: p.images[1]?.url ?? null,
  }));
  const hasWhatsapp = !!whatsappUrl(settings.store.whatsapp);
  const notes = Array.from(
    new Set(products.flatMap((p) => { const n = lang === "ar" ? p.notesAr : p.notesEn; return [...n.top, ...n.heart, ...n.base]; })),
  );
  const craftImage = products[2]?.images[1]?.url ?? products[0]?.images[1]?.url ?? "/products/clear-water.webp";
  const ritualImage = products[0]?.images[0]?.url ?? "/products/amber-studio.webp";

  return (
    <>
      <Hero scents={scents} />

      {/* Notes ribbon */}
      {notes.length > 0 && (
        <div className="overflow-hidden border-y border-line py-6" aria-hidden>
          <div className="marquee flex w-max items-center gap-10 whitespace-nowrap">
            {[...notes, ...notes, ...notes, ...notes].map((n, i) => (
              <span key={i} className="flex items-center gap-10">
                <span className={`font-display text-4xl md:text-5xl ${i % 2 ? "text-transparent [-webkit-text-stroke:1px_var(--ink)]" : ""}`}>
                  {n}
                </span>
                <svg viewBox="0 0 20 20" className="size-4 text-accent" fill="currentColor">
                  <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z" />
                </svg>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Collection */}
      <section className="mx-auto max-w-[1440px] px-5 pt-28 md:px-10 md:pt-40" id="collection">
        <div className="mb-14 grid gap-6 md:grid-cols-[1fr_1fr] md:items-end">
          <div>
            <Reveal>
              <p className="eyebrow mb-5">{t.home.collectionEyebrow}</p>
            </Reveal>
            <h2 className="font-display text-[clamp(2.6rem,5.5vw,5rem)] leading-[1]">
              <RiseText text={t.home.collectionTitle} />
            </h2>
          </div>
          <Reveal delay={0.15}>
            <p className="max-w-md text-lg text-muted md:ms-auto">{t.home.collectionBody}</p>
          </Reveal>
        </div>
        <div className="grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.12} className={i % 3 === 1 ? "lg:mt-24" : i % 3 === 2 ? "lg:mt-12" : ""}>
              <ProductCard p={c} index={i} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Craft */}
      <section className="mx-auto mt-32 grid max-w-[1440px] gap-12 px-5 md:mt-48 md:grid-cols-2 md:gap-20 md:px-10">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] bg-bg-2">
            <Image src={craftImage} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <Symbol className="absolute -bottom-10 end-6 h-28 w-auto text-accent md:-end-10 md:h-36" />
        </Reveal>
        <div className="flex flex-col justify-center gap-8">
          <Reveal>
            <p className="eyebrow">{t.home.craftEyebrow}</p>
          </Reveal>
          <h2 className="font-display text-[clamp(2.6rem,5vw,4.6rem)] leading-[1]">
            <RiseText text={t.home.craftTitle} />
          </h2>
          <Reveal delay={0.1}>
            <p className="max-w-lg text-lg text-muted">{t.home.craftBody}</p>
          </Reveal>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {t.home.craftPoints.map((pt, i) => (
              <Reveal key={pt.k} delay={0.15 + i * 0.08}>
                <li className="grid grid-cols-[5rem_1fr] items-baseline gap-6 py-5">
                  <span className="font-display text-2xl text-accent">{pt.k}</span>
                  <span className="text-ink-2">{pt.v}</span>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Quote */}
      <section className="mx-auto mt-32 max-w-5xl px-5 text-center md:mt-48">
        <Reveal>
          <svg viewBox="0 0 20 20" className="mx-auto mb-10 size-6 text-accent" fill="currentColor" aria-hidden>
            <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z" />
          </svg>
        </Reveal>
        <blockquote className="font-display text-[clamp(2rem,4.2vw,3.8rem)] leading-[1.15]">
          <RiseText text={t.home.quote} />
        </blockquote>
      </section>

      {/* Ritual */}
      <section className="mx-auto mt-32 max-w-[1440px] px-5 md:mt-48 md:px-10">
        <div className="grid gap-12 md:grid-cols-[0.9fr_1.1fr] md:gap-20">
          <div className="md:sticky md:top-28 md:self-start">
            <Reveal>
              <p className="eyebrow mb-5">{t.home.ritualEyebrow}</p>
            </Reveal>
            <h2 className="font-display mb-10 text-[clamp(2.6rem,5vw,4.6rem)] leading-[1]">
              <RiseText text={t.home.ritualTitle} />
            </h2>
            <Reveal className="relative aspect-[5/4] overflow-hidden rounded-[2px] bg-bg-2">
              <Image src={ritualImage} alt="" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
            </Reveal>
          </div>
          <ol className="flex flex-col">
            {t.home.ritualSteps.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.08}>
                <li className="grid grid-cols-[auto_1fr] gap-8 border-t border-line py-12 md:py-16">
                  <span className="pt-2 text-lg font-light tracking-[0.2em] text-accent tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-display mb-3 text-3xl md:text-4xl">{s.t}</h3>
                    <p className="max-w-md text-lg text-muted">{s.d}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Cash on delivery */}
      <section className="mx-auto mt-32 max-w-[1440px] px-5 md:mt-40 md:px-10">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2px] bg-inverse px-6 py-16 text-inverse-ink md:px-16 md:py-24">
            <div
              aria-hidden
              className="absolute -end-24 -top-24 size-[28rem] rounded-full opacity-30 blur-3xl"
              style={{ background: "radial-gradient(circle, var(--sand), transparent 70%)" }}
            />
            <div className="relative grid gap-12 md:grid-cols-[1.2fr_1fr] md:items-end">
              <div>
                <CashIcon className="mb-8 size-10 opacity-80" />
                <h2 className="font-display text-[clamp(2.6rem,5vw,4.8rem)] leading-[1]">{t.home.codTitle}</h2>
                <p className="mt-6 max-w-md text-lg opacity-75">{t.home.codBody}</p>
              </div>
              <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[2px] bg-current/15">
                {t.home.promises(hasWhatsapp).map((p) => (
                  <li key={p} className="bg-inverse p-6 text-[1.05rem]">
                    <svg viewBox="0 0 20 20" className="mb-4 size-3.5 text-sand dark:text-lagoon" fill="currentColor" aria-hidden>
                      <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z" />
                    </svg>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <Link href={`/${lang}/shop`} className="btn btn-gold relative mt-12 dark:bg-teal dark:text-cream dark:hover:bg-lagoon">
              {t.hero.cta}
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
