"use client";

import Link from "next/link";
import { useLocale } from "@/components/Providers";

export default function NotFound() {
  const { t, locale } = useLocale();
  return (
    <section className="mx-auto flex min-h-[70dvh] max-w-[1440px] flex-col items-start justify-center gap-8 px-5 py-24 md:px-10">
      <p className="eyebrow">404</p>
      <h1 className="font-display text-[clamp(3rem,8vw,7rem)] leading-[0.95] [html[lang=ar]_&]:leading-[1.3]">{t.notFound.title}</h1>
      <p className="max-w-md text-lg text-ink-2">{t.notFound.body}</p>
      <div className="flex flex-wrap gap-4">
        <Link href={`/${locale}`} className="btn btn-primary">{t.notFound.cta}</Link>
        <Link href={`/${locale}/shop`} className="btn btn-ghost">{t.nav.shop}</Link>
      </div>
    </section>
  );
}
