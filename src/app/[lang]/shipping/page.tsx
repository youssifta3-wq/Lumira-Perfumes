import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPage, Sections } from "@/components/store/ContentPage";
import { getPage } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { whatsappUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/shipping">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const page = getPage("shipping", lang);
  return { title: page.title, description: page.intro };
}

export default async function Page({ params }: PageProps<"/[lang]/shipping">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const settings = await getSettings();
  const eta = lang === "ar" ? settings.shipping.etaAr : settings.shipping.etaEn;
  const hasWhatsapp = !!whatsappUrl(settings.store.whatsapp);
  const page = getPage("shipping", lang, { eta, hasWhatsapp });
  return (
    <ContentPage title={page.title} intro={page.intro}>
      <Sections sections={page.sections} />
    </ContentPage>
  );
}
