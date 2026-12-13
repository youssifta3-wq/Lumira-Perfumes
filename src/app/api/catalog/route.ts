import { getActiveProducts, getRatings } from "@/lib/catalog";
import { isLocale } from "@/lib/i18n";
import { toCard } from "@/lib/view-models";

export const dynamic = "force-dynamic";

/** Small catalogue endpoint used by the search overlay and the wishlist page. */
export async function GET(req: Request) {
  const lang = new URL(req.url).searchParams.get("lang") ?? "en";
  const locale = isLocale(lang) ? lang : "en";
  const [products, ratings] = await Promise.all([getActiveProducts(), getRatings()]);
  return Response.json(
    products.map((p) => toCard(p, locale, ratings.get(p.id))),
    { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" } },
  );
}
