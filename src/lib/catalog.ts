import "server-only";
import { and, asc, avg, count, desc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { Product, ProductImage, Variant } from "@/db/schema";

export type ProductWithRelations = Product & { variants: Variant[]; images: ProductImage[] };

async function attach(rows: Product[]): Promise<ProductWithRelations[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [vs, imgs] = await Promise.all([
    db.select().from(s.variants).where(inArray(s.variants.productId, ids)).orderBy(asc(s.variants.sortOrder), asc(s.variants.sizeMl)),
    db.select().from(s.productImages).where(inArray(s.productImages.productId, ids)).orderBy(asc(s.productImages.sortOrder)),
  ]);
  return rows.map((r) => ({
    ...r,
    variants: vs.filter((v) => v.productId === r.id),
    images: imgs.filter((i) => i.productId === r.id),
  }));
}

export async function getActiveProducts() {
  const rows = await db
    .select()
    .from(s.products)
    .where(eq(s.products.status, "active"))
    .orderBy(asc(s.products.sortOrder), asc(s.products.id));
  return attach(rows);
}

export async function getProductBySlug(slug: string, { includeDrafts = false } = {}) {
  const row = await db
    .select()
    .from(s.products)
    .where(includeDrafts ? eq(s.products.slug, slug) : and(eq(s.products.slug, slug), eq(s.products.status, "active")))
    .get();
  if (!row) return null;
  return (await attach([row]))[0];
}

export async function getAllProductsForAdmin() {
  const rows = await db.select().from(s.products).orderBy(asc(s.products.sortOrder), asc(s.products.id));
  return attach(rows);
}

export async function getProductById(id: number) {
  const row = await db.select().from(s.products).where(eq(s.products.id, id)).get();
  if (!row) return null;
  return (await attach([row]))[0];
}

export const minPrice = (p: ProductWithRelations) =>
  p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : 0;
export const totalStock = (p: ProductWithRelations) => p.variants.reduce((a, v) => a + v.stock, 0);

/** Minimal shape sent to client components. */
export type ProductCardData = {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  family: string;
  liquidColor: string;
  image: string;
  hoverImage: string | null;
  fromPrice: number;
  soldOut: boolean;
  sizes: number[];
  families: string[];
  rating: number;
  reviewCount: number;
  createdAt: number;
  sortOrder: number;
  searchText: string;
};

export type Rating = { avg: number; count: number };

export async function getRatings(productIds?: number[]): Promise<Map<number, Rating>> {
  const rows = await db
    .select({ productId: s.reviews.productId, avg: avg(s.reviews.rating), n: count() })
    .from(s.reviews)
    .where(
      productIds?.length
        ? and(eq(s.reviews.status, "approved"), inArray(s.reviews.productId, productIds))
        : eq(s.reviews.status, "approved"),
    )
    .groupBy(s.reviews.productId);
  return new Map(rows.map((r) => [r.productId, { avg: Number(r.avg ?? 0), count: r.n }]));
}

export async function getApprovedReviews(productId: number) {
  return db
    .select()
    .from(s.reviews)
    .where(and(eq(s.reviews.productId, productId), eq(s.reviews.status, "approved")))
    .orderBy(desc(s.reviews.createdAt))
    .limit(50);
}

/** Exact per-star histogram across ALL approved reviews for a product (uncapped). */
export async function getRatingDistribution(productId: number): Promise<Record<1 | 2 | 3 | 4 | 5, number>> {
  const rows = await db
    .select({ rating: s.reviews.rating, n: count() })
    .from(s.reviews)
    .where(and(eq(s.reviews.productId, productId), eq(s.reviews.status, "approved")))
    .groupBy(s.reviews.rating);
  const out: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of rows) {
    if (r.rating >= 1 && r.rating <= 5) out[r.rating as 1 | 2 | 3 | 4 | 5] = r.n;
  }
  return out;
}
