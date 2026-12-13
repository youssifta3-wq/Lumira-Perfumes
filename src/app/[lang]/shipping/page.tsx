import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPage, Sections } from "@/components/store/ContentPage";
import { PAGES } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/shipping">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: PAGES.shipping[lang].title, description: PAGES.shipping[lang].intro };
}

export default async function Page({ params }: PageProps<"/[lang]/shipping">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const page = PAGES.shipping[lang];
  return (
    <ContentPage title={page.title} intro={page.intro}>
      <Sections sections={page.sections} />
    </ContentPage>
  );
}
