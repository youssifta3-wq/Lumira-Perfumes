import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPage, Sections } from "@/components/store/ContentPage";
import { getPage } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const page = getPage("terms", lang);
  return { title: page.title, description: page.intro };
}

export default async function Page({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const page = getPage("terms", lang);
  return (
    <ContentPage title={page.title} intro={page.intro}>
      <Sections sections={page.sections} />
    </ContentPage>
  );
}
