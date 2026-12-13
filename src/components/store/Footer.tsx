"use client";

import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { Symbol } from "@/components/brand/Symbol";
import { useLocale } from "@/components/Providers";
import { whatsappUrl } from "@/lib/format";

export function Footer({
  instagram,
  whatsapp,
  products,
}: {
  instagram: string;
  whatsapp: string;
  products: { slug: string; name: string }[];
}) {
  const { locale, t } = useLocale();
  const year = new Date().getFullYear();
  const wa = whatsappUrl(whatsapp);
  return (
    <footer className="relative mt-32 overflow-hidden bg-teal text-cream [--star:#d7b98a]">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 pt-20 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-10">
        <div className="flex flex-col gap-6">
          <Symbol className="h-16 w-auto self-start text-sand" />
          <p className="font-display max-w-xs text-2xl leading-snug text-cream/90">{t.footer.tagline}</p>
        </div>
        <FooterCol title={t.footer.shop}>
          <Link href={`/${locale}/shop`} className="link-underline">{t.shop.title}</Link>
          {products.map((p) => (
            <Link key={p.slug} href={`/${locale}/product/${p.slug}`} className="link-underline">
              {p.name}
            </Link>
          ))}
        </FooterCol>
        <FooterCol title={t.footer.help}>
          <Link href={`/${locale}/track`} className="link-underline">{t.pages.track}</Link>
          <Link href={`/${locale}/shipping`} className="link-underline">{t.pages.shipping}</Link>
          <Link href={`/${locale}/faq`} className="link-underline">{t.pages.faq}</Link>
          <Link href={`/${locale}/contact`} className="link-underline">{t.pages.contact}</Link>
          <Link href={`/${locale}/account`} className="link-underline">{t.nav.account}</Link>
          <Link href={`/${locale}/wishlist`} className="link-underline">{t.nav.wishlist}</Link>
        </FooterCol>
        <FooterCol title={t.footer.follow}>
          {instagram && (
            <a href={instagram} target="_blank" rel="noreferrer" className="link-underline">
              {t.footer.instagram}
            </a>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="link-underline">
              {t.footer.whatsapp}
            </a>
          )}
          <Link href={`/${locale}/story`} className="link-underline">{t.nav.story}</Link>
        </FooterCol>
      </div>
      <div className="mx-auto mt-24 max-w-[1440px] px-5 md:px-10" aria-hidden>
        <Wordmark className="-mb-[3.5%] w-full text-sand/90" />
      </div>
      <div className="relative border-t border-cream/10">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-sm text-cream/55 md:px-10">
          <span>© {year} {t.footer.brand}. {t.footer.rights}</span>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href={`/${locale}/privacy`} className="hover:text-cream">{t.pages.privacy}</Link>
            <Link href={`/${locale}/terms`} className="hover:text-cream">{t.pages.terms}</Link>
            <span>{locale === "ar" ? "صُنع في مصر" : "Made in Egypt"}</span>
          </nav>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 text-[1.05rem]">
      <h3 className="eyebrow mb-2 !text-sand">{title}</h3>
      {children}
    </div>
  );
}
