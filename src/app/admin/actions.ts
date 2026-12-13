"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import sharp from "sharp";
import { db, schema as s } from "@/db";
import { createAdminSession, destroyAdminSession, requireAdmin } from "@/lib/auth";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/password";
import { saveSetting } from "@/lib/settings";
import { slugify } from "@/lib/format";
import { GOVERNORATES } from "@/lib/governorates";
import type { OrderStatus } from "@/db/schema";
import { UPLOAD_DIR } from "@/lib/uploads";
import { NEXT_STATUSES } from "@/lib/order-flow";
import { RateLimiter, getClientIp } from "@/lib/rate-limit";

const refreshStore = () => {
  revalidatePath("/", "layout");
  revalidatePath("/api/catalog");
};

const UPLOAD_URL_RE = /^\/uploads\/([a-f0-9-]{36}\.webp)$/;

async function cleanupOrphanUploads(urls: string[]) {
  const candidates = [...new Set(urls.filter((u) => UPLOAD_URL_RE.test(u)))];
  if (!candidates.length) return;
  const [stillProduct, stillOrder] = await Promise.all([
    db.select({ url: s.productImages.url }).from(s.productImages).where(inArray(s.productImages.url, candidates)),
    db.select({ url: s.orderItems.image }).from(s.orderItems).where(inArray(s.orderItems.image, candidates)),
  ]);
  const used = new Set([...stillProduct.map((r) => r.url), ...stillOrder.map((r) => r.url)]);
  for (const url of candidates) {
    if (used.has(url)) continue;
    const match = UPLOAD_URL_RE.exec(url);
    if (!match) continue;
    await unlink(path.join(UPLOAD_DIR, match[1])).catch(() => {});
  }
}

/* ───────────── Auth ───────────── */

const loginByIpEmail = new RateLimiter(5, 10 * 60_000);
const loginByIp = new RateLimiter(20, 10 * 60_000);
const passwordChangeLimit = new RateLimiter(5, 10 * 60_000);

export async function login(_: { error?: string } | null, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const ip = await getClientIp();
  const pairKey = `${ip}:${email || "unknown"}`;
  if (loginByIpEmail.isBlocked(pairKey) || loginByIp.isBlocked(ip)) {
    return { error: "Too many attempts. Try again in 10 minutes." };
  }

  const admin = await db.select().from(s.admins).where(eq(s.admins.email, email)).get();
  const ok = await verifyPassword(password, admin ? admin.passwordHash : DUMMY_HASH);
  if (!admin || !ok) {
    loginByIpEmail.hit(pairKey);
    loginByIp.hit(ip);
    return { error: "That username and password don't match." };
  }
  loginByIpEmail.reset(pairKey);
  await createAdminSession(admin.id, admin.passwordHash);
  redirect("/admin");
}

export async function logout() {
  await destroyAdminSession();
  redirect("/admin/login");
}

export async function changePassword(_: { error?: string; ok?: boolean } | null, form: FormData) {
  const admin = await requireAdmin();
  const ip = await getClientIp();
  if (!passwordChangeLimit.take(`${ip}:${admin.id}`)) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 10) return { error: "Use at least 10 characters." };
  const row = await db.select().from(s.admins).where(eq(s.admins.id, admin.id)).get();
  if (!row || !(await verifyPassword(current, row.passwordHash))) return { error: "Your current password is wrong." };
  const newHash = await hashPassword(next);
  await db.update(s.admins).set({ passwordHash: newHash }).where(eq(s.admins.id, admin.id));
  // Rotate cookie so this browser stays signed in while every other session is revoked.
  await createAdminSession(admin.id, newHash);
  return { ok: true };
}

/* ───────────── Products ───────────── */

const NotesSchema = z.object({ top: z.array(z.string()), heart: z.array(z.string()), base: z.array(z.string()) });
const splitNotes = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/[,،\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 8);

const VariantInput = z.object({
  id: z.number().int().positive().optional(),
  sizeMl: z.number().int().min(1).max(1000),
  price: z.number().int().min(0).max(1_000_000),
  compareAtPrice: z.number().int().min(0).max(1_000_000).nullable(),
  stock: z.number().int().min(0).max(100_000),
  sku: z.string().max(40),
});

const LOCAL_IMAGE_RE = /^\/(?:products|uploads)\/[a-zA-Z0-9._-]+$/;
const ImageInput = z.object({
  id: z.number().int().positive().optional(),
  url: z.string().min(1).max(300).regex(LOCAL_IMAGE_RE),
  altEn: z.string().max(200),
  altAr: z.string().max(200),
});

export type ProductFormState = { error?: string; fieldErrors?: Record<string, string>; savedAt?: number } | null;

export async function saveProduct(_: ProductFormState, form: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const id = Number(form.get("id") || 0) || null;
  const fieldErrors: Record<string, string> = {};
  const str = (k: string, max = 4000) => String(form.get(k) ?? "").trim().slice(0, max);

  const nameEn = str("nameEn", 80);
  const nameAr = str("nameAr", 80);
  if (!nameEn) fieldErrors.nameEn = "Required";
  if (!nameAr) fieldErrors.nameAr = "Required";
  const slug = slugify(str("slug", 80) || nameEn);
  if (!slug) fieldErrors.slug = "Required";
  const liquidColor = /^#[0-9a-f]{6}$/i.test(str("liquidColor")) ? str("liquidColor") : "#d9822b";
  const status = z.enum(["active", "draft", "archived"]).catch("draft").parse(str("status"));

  let variants: z.infer<typeof VariantInput>[] = [];
  let images: z.infer<typeof ImageInput>[] = [];
  try {
    variants = z.array(VariantInput).max(8).parse(JSON.parse(str("variants", 20000) || "[]"));
    images = z.array(ImageInput).max(12).parse(JSON.parse(str("images", 20000) || "[]"));
  } catch {
    return { error: "Some sizes or images are not valid. Check the numbers and try again." };
  }
  if (status === "active" && variants.length === 0) fieldErrors.variants = "An active product needs at least one size.";

  if (slug) {
    const clash = await db
      .select({ id: s.products.id })
      .from(s.products)
      .where(id ? and(eq(s.products.slug, slug), ne(s.products.id, id)) : eq(s.products.slug, slug))
      .get();
    if (clash) fieldErrors.slug = "Another product already uses this link.";
  }
  if (Object.keys(fieldErrors).length) return { fieldErrors, error: "Please fix the highlighted fields." };

  const values = {
    slug,
    nameEn,
    nameAr,
    taglineEn: str("taglineEn", 200),
    taglineAr: str("taglineAr", 200),
    descriptionEn: str("descriptionEn"),
    descriptionAr: str("descriptionAr"),
    familyEn: str("familyEn", 80),
    familyAr: str("familyAr", 80),
    notesEn: NotesSchema.parse({ top: splitNotes(form.get("notesEn.top")), heart: splitNotes(form.get("notesEn.heart")), base: splitNotes(form.get("notesEn.base")) }),
    notesAr: NotesSchema.parse({ top: splitNotes(form.get("notesAr.top")), heart: splitNotes(form.get("notesAr.heart")), base: splitNotes(form.get("notesAr.base")) }),
    liquidColor,
    status,
    featured: form.get("featured") === "on",
    sortOrder: Number(form.get("sortOrder") || 0) || 0,
    updatedAt: new Date(),
  };

  let removedImageUrls: string[] = [];
  const productId = await db.transaction(async (tx) => {
    let pid = id;
    if (pid) {
      await tx.update(s.products).set(values).where(eq(s.products.id, pid));
    } else {
      const [row] = await tx.insert(s.products).values(values).returning({ id: s.products.id });
      pid = row.id;
    }
    // Variants: update existing, insert new, delete removed.
    const keep = variants.filter((v) => v.id).map((v) => v.id!);
    const existing = await tx.select({ id: s.variants.id }).from(s.variants).where(eq(s.variants.productId, pid));
    const toDelete = existing.map((e) => e.id).filter((x) => !keep.includes(x));
    if (toDelete.length) await tx.delete(s.variants).where(inArray(s.variants.id, toDelete));
    for (const [i, v] of variants.entries()) {
      const row = { sizeMl: v.sizeMl, price: v.price, compareAtPrice: v.compareAtPrice, stock: v.stock, sku: v.sku, sortOrder: i };
      if (v.id && existing.some((e) => e.id === v.id)) await tx.update(s.variants).set(row).where(eq(s.variants.id, v.id));
      else await tx.insert(s.variants).values({ ...row, productId: pid });
    }
    // Images: same approach, order = list order.
    const keepImg = images.filter((im) => im.id).map((im) => im.id!);
    const existingImg = await tx
      .select({ id: s.productImages.id, url: s.productImages.url })
      .from(s.productImages)
      .where(eq(s.productImages.productId, pid));
    const removedRows = existingImg.filter((e) => !keepImg.includes(e.id));
    removedImageUrls = removedRows.map((e) => e.url);
    const delImg = removedRows.map((e) => e.id);
    if (delImg.length) await tx.delete(s.productImages).where(inArray(s.productImages.id, delImg));
    for (const [i, im] of images.entries()) {
      const row = { url: im.url, altEn: im.altEn, altAr: im.altAr, sortOrder: i };
      if (im.id && existingImg.some((e) => e.id === im.id)) await tx.update(s.productImages).set(row).where(eq(s.productImages.id, im.id));
      else await tx.insert(s.productImages).values({ ...row, productId: pid });
    }
    return pid;
  });

  await cleanupOrphanUploads(removedImageUrls);
  refreshStore();
  revalidatePath("/admin", "layout");
  if (!id) redirect(`/admin/products/${productId}?created=1`);
  return { savedAt: Date.now() };
}

export async function deleteProduct(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  // Products that appear in orders are archived instead, so order history stays intact.
  const used = await db.select({ id: s.orderItems.id }).from(s.orderItems).where(eq(s.orderItems.productId, id)).get();
  if (used) {
    await db.update(s.products).set({ status: "archived", updatedAt: new Date() }).where(eq(s.products.id, id));
  } else {
    const imgs = await db.select({ url: s.productImages.url }).from(s.productImages).where(eq(s.productImages.productId, id));
    await db.delete(s.products).where(eq(s.products.id, id));
    await cleanupOrphanUploads(imgs.map((i) => i.url));
  }
  refreshStore();
  revalidatePath("/admin", "layout");
  redirect("/admin/products");
}

export async function updateStock(form: FormData) {
  await requireAdmin();
  const variantId = Number(form.get("variantId"));
  const stock = Math.max(0, Math.min(100_000, Math.floor(Number(form.get("stock")))));
  if (!Number.isInteger(variantId) || variantId <= 0 || Number.isNaN(stock)) return;
  await db.update(s.variants).set({ stock }).where(eq(s.variants.id, variantId));
  refreshStore();
  revalidatePath("/admin", "layout");
}

export async function uploadImage(form: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "No file received." };
  if (file.size > 12 * 1024 * 1024) return { error: "Images must be under 12 MB." };
  if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(file.type)) return { error: "Use a JPG, PNG, WebP or AVIF image." };
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const out = await sharp(input).rotate().resize({ width: 1600, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    const name = `${randomUUID()}.webp`;
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, name), out);
    return { url: `/uploads/${name}` };
  } catch {
    return { error: "That image couldn't be read." };
  }
}

/* ───────────── Orders ───────────── */

export async function setOrderStatus(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const to = String(form.get("status")) as OrderStatus;
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  if (!Number.isInteger(id) || id <= 0) return;

  const updated = await db.transaction(async (tx) => {
    const order = await tx.select().from(s.orders).where(eq(s.orders.id, id)).get();
    if (!order || !NEXT_STATUSES[order.status].includes(to)) return false;

    const res = await tx
      .update(s.orders)
      .set({ status: to, updatedAt: new Date() })
      .where(and(eq(s.orders.id, id), eq(s.orders.status, order.status)));
    if (res.rowsAffected !== 1) return false;

    await tx.insert(s.orderEvents).values({ orderId: id, status: to, note });
    // Put stock back when an order won't be fulfilled.
    if (to === "cancelled" || to === "returned") {
      const items = await tx.select().from(s.orderItems).where(eq(s.orderItems.orderId, id));
      for (const it of items) {
        if (it.variantId)
          await tx.update(s.variants).set({ stock: sql`${s.variants.stock} + ${it.quantity}` }).where(eq(s.variants.id, it.variantId));
      }
    }
    // A cancelled order gives its coupon use back.
    if (to === "cancelled" && order.couponCode)
      await tx
        .update(s.coupons)
        .set({ usedCount: sql`max(${s.coupons.usedCount} - 1, 0)` })
        .where(eq(s.coupons.code, order.couponCode));
    return true;
  });

  if (!updated) return;
  refreshStore();
  revalidatePath("/admin", "layout");
}

export async function addOrderNote(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  if (!Number.isInteger(id) || id <= 0 || !note) return;
  await db.insert(s.orderEvents).values({ orderId: id, status: "note", note });
  revalidatePath(`/admin/orders/${id}`);
}

/* ───────────── Settings ───────────── */

export async function saveSettings(_: { ok?: boolean; error?: string } | null, form: FormData) {
  await requireAdmin();
  const num = (k: string, d = 0) => {
    const v = Number(form.get(k));
    return Number.isFinite(v) && v >= 0 ? Math.floor(v) : d;
  };
  const instagram = String(form.get("instagram") ?? "").trim().slice(0, 200);
  if (instagram) {
    try {
      const parsed = new URL(instagram);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return { error: "Instagram link must start with https://" };
      }
    } catch {
      return { error: "Enter a valid Instagram URL (starting with https://), or leave it blank." };
    }
  }
  const rates: Record<string, number> = {};
  for (const g of GOVERNORATES) {
    const raw = String(form.get(`rate.${g.code}`) ?? "").trim();
    if (raw !== "") rates[g.code] = num(`rate.${g.code}`);
  }
  await saveSetting("shipping", {
    rates,
    default: num("default", 90),
    freeOver: num("freeOver", 0),
    etaEn: String(form.get("etaEn") ?? "").trim().slice(0, 80),
    etaAr: String(form.get("etaAr") ?? "").trim().slice(0, 80),
  });
  await saveSetting("store", {
    whatsapp: String(form.get("whatsapp") ?? "").replace(/[^\d+]/g, "").slice(0, 20),
    instagram,
    announcementEn: String(form.get("announcementEn") ?? "").trim().slice(0, 200),
    announcementAr: String(form.get("announcementAr") ?? "").trim().slice(0, 200),
  });
  refreshStore();
  return { ok: true };
}
