import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPage } from "@/components/store/ContentPage";
import { ContactForm } from "@/components/store/ContactForm";
import { getDict, isLocale } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "تواصل معنا" : "Contact" };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const { store } = await getSettings();
  const wa = store.whatsapp ? `https://wa.me/${store.whatsapp.replace(/\D/g, "")}` : null;
  return (
    <ContentPage title={t.contact.title} intro={t.contact.body}>
      <div className="grid gap-14 md:grid-cols-[1.4fr_1fr]">
        <ContactForm />
        <aside className="flex flex-col gap-6">
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="btn btn-primary self-start">
              {t.contact.whatsapp}
            </a>
          )}
          {store.instagram && (
            <a href={store.instagram} target="_blank" rel="noreferrer" className="link-underline self-start text-lg">
              Instagram
            </a>
          )}
          <div className="rounded-[2px] bg-surface p-6 text-ink-2">
            <p className="font-display mb-2 text-2xl">{t.pages.track}</p>
            <p className="mb-4 text-muted">{t.track.body}</p>
            <a href={`/${lang}/track`} className="link-underline">
              {t.track.submit} →
            </a>
          </div>
        </aside>
      </div>
    </ContentPage>
  );
}
