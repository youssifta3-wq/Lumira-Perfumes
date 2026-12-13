import "server-only";
import { minPrice, totalStock, type ProductCardData, type ProductWithRelations, type Rating } from "./catalog";
import { pick, type Locale } from "./i18n";

export function toCard(p: ProductWithRelations, locale: Locale, rating?: Rating): ProductCardData {
  return {
    id: p.id,
    slug: p.slug,
    name: pick(p, "name", locale),
    tagline: pick(p, "tagline", locale),
    family: pick(p, "family", locale),
    liquidColor: p.liquidColor,
    image: p.images[0]?.url ?? "/products/amber-studio.webp",
    hoverImage: p.images[1]?.url ?? null,
    fromPrice: minPrice(p),
    soldOut: totalStock(p) <= 0,
    sizes: [...new Set(p.variants.map((v) => v.sizeMl))].sort((a, b) => a - b),
    families: pick(p, "family", locale)
      .split(/[·,،/]/)
      .map((x) => x.trim())
      .filter(Boolean),
    rating: rating?.avg ?? 0,
    reviewCount: rating?.count ?? 0,
    createdAt: p.createdAt.getTime(),
    sortOrder: p.sortOrder,
    searchText: [p.nameEn, p.nameAr, p.taglineEn, p.taglineAr, p.familyEn, p.familyAr, ...p.notesEn.top, ...p.notesEn.heart, ...p.notesEn.base, ...p.notesAr.top, ...p.notesAr.heart, ...p.notesAr.base]
      .join(" ")
      .toLowerCase(),
  };
}
