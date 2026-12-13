import type { MetadataRoute } from "next";
import { getActiveProducts } from "@/lib/catalog";
import { LOCALES } from "@/lib/i18n";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

const PAGES = ["", "/shop", "/story", "/faq", "/shipping", "/contact", "/track", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await getActiveProducts();
  const paths = [...PAGES, ...products.map((p) => `/product/${p.slug}`)];
  return paths.flatMap((path) =>
    LOCALES.map((l) => ({
      url: `${base}/${l}${path}`,
      changeFrequency: path.startsWith("/product") || path === "/shop" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "" ? 1 : path.startsWith("/product") ? 0.9 : 0.5,
      alternates: { languages: Object.fromEntries(LOCALES.map((x) => [x, `${base}/${x}${path}`])) },
    })),
  );
}
