import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentPage } from "@/components/store/ContentPage";
import { Accordion } from "@/components/store/ProductView";
import { FAQ } from "@/lib/content";
import { getDict, isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/faq">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "الأسئلة الشائعة" : "FAQ" };
}

export default async function FaqPage({ params }: PageProps<"/[lang]/faq">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const faq = FAQ[lang];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <ContentPage title={t.pages.faq}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Accordion items={faq.map((f) => ({ title: f.q, body: f.a }))} />
      <div className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-[2px] bg-surface p-8">
        <p className="font-display text-2xl">{t.contact.body}</p>
        <Link href={`/${lang}/contact`} className="btn btn-primary">
          {t.contact.title}
        </Link>
      </div>
    </ContentPage>
  );
}
