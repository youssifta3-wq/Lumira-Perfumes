import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/en/checkout", "/ar/checkout", "/en/account", "/ar/account", "/en/order/", "/ar/order/"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
