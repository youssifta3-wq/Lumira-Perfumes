import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { fontVars } from "../fonts";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { CartDrawer } from "@/components/store/CartDrawer";
import { dir, isLocale, pick } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { getActiveProducts } from "@/lib/catalog";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: ar ? "لوميرا · عطور" : "Lumira · Perfume", template: ar ? "%s · لوميرا" : "%s · Lumira" },
    description: ar
      ? "عطور لوميرا: ضوء في زجاجة، بغطاء من خشب البلوط. الدفع عند الاستلام في كل مصر."
      : "Lumira perfume: bottled light with a solid oak cap. Cash on delivery across Egypt.",
    alternates: { languages: { en: "/en", ar: "/ar" } },
    openGraph: { images: ["/products/amber-studio.webp"], siteName: "Lumira" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a1a20" },
    { media: "(prefers-color-scheme: light)", color: "#f4eee2" },
  ],
};

export default async function StoreLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [settings, products] = await Promise.all([getSettings(), getActiveProducts()]);
  const announcement = pick(settings.store, "announcement", lang);

  return (
    <html lang={lang} dir={dir(lang)} className={fontVars} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="grain min-h-dvh overflow-x-clip">
        <Providers locale={lang}>
          <Header announcement={announcement} />
          <main id="main">{children}</main>
          <Footer
            instagram={settings.store.instagram}
            whatsapp={settings.store.whatsapp}
            products={products.map((p) => ({ slug: p.slug, name: pick(p, "name", lang) }))}
          />
          <CartDrawer freeOver={settings.shipping.freeOver} />
        </Providers>
      </body>
    </html>
  );
}
