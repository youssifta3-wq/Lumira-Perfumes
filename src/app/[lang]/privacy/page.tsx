import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPage, Sections } from "@/components/store/ContentPage";
import { getPage } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const page = getPage("privacy", lang);
  return { title: page.title, description: page.intro };
}

export default async function Page({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const page = getPage("privacy", lang);
  return (
    <ContentPage title={page.title} intro={page.intro}>
      <Sections sections={page.sections} />
    </ContentPage>
  );
}
