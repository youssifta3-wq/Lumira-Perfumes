import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal, RiseText } from "@/components/store/Reveal";
import { Symbol } from "@/components/brand/Symbol";
import { getDict, isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/story">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "حكايتنا" : "Our story" };
}

export default async function Story({ params }: PageProps<"/[lang]/story">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-10">
      <header className="flex flex-col items-center pt-20 text-center md:pt-28">
        <Reveal>
          <Symbol className="mb-10 h-24 w-auto text-accent" />
        </Reveal>
        <p className="eyebrow mb-6">{t.story.eyebrow}</p>
        <h1 className="font-display text-[clamp(3.4rem,9vw,8.5rem)] leading-[0.95]">
          <RiseText text={t.story.title} />
        </h1>
      </header>

      <Reveal className="relative mx-auto mt-20 aspect-[16/9] max-w-6xl overflow-hidden rounded-t-[999px] bg-bg-2">
        <Image src="/products/blue-water.webp" alt="" fill sizes="100vw" className="object-cover object-[50%_60%]" priority />
      </Reveal>

      <div className="mx-auto mt-24 grid max-w-5xl gap-14 md:grid-cols-[auto_1fr]">
        <span className="font-display text-8xl leading-none text-accent" aria-hidden>
          {lang === "ar" ? "«" : "“"}
        </span>
        <div className="flex flex-col gap-8">
          {t.story.body.map((para, i) => (
            <Reveal key={i} delay={i * 0.08}>
              <p className={i === 0 ? "font-display text-3xl leading-snug md:text-4xl" : "text-xl text-muted"}>{para}</p>
            </Reveal>
          ))}
          <Reveal>
            <Link href={`/${lang}/shop`} className="btn btn-primary mt-4">
              {t.hero.cta}
            </Link>
          </Reveal>
        </div>
      </div>

      <div className="mt-28 grid grid-cols-2 gap-4 md:grid-cols-3">
        {["/products/amber-water.webp", "/products/clear-studio.webp", "/products/blue-studio.webp"].map((src, i) => (
          <Reveal key={src} delay={i * 0.1} className={`relative aspect-[4/5] overflow-hidden rounded-[2px] bg-bg-2 ${i === 2 ? "hidden md:block" : ""}`}>
            <Image src={src} alt="" fill sizes="(min-width: 768px) 33vw, 50vw" className="object-cover" />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
