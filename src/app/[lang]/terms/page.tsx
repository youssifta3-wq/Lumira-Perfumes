import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPage, Sections } from "@/components/store/ContentPage";
import { PAGES } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: PAGES.terms[lang].title, description: PAGES.terms[lang].intro };
}

export default async function Page({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const page = PAGES.terms[lang];
  return (
    <ContentPage title={page.title} intro={page.intro}>
      <Sections sections={page.sections} />
    </ContentPage>
  );
}
