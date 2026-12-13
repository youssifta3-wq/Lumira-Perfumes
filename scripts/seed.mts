/**
 * Seeds the Lumira catalogue, shipping settings and the first admin account.
 * Safe to re-run: existing products (matched by slug), settings and admins are left alone.
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... npm run db:seed
 */
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import * as s from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { DEFAULT_SETTINGS } from "../src/lib/settings-defaults";

const client = createClient({
  url: process.env.DATABASE_URL ?? "file:./data/lumira.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});
const db = drizzle(client, { schema: s });

const catalogue = [
  {
    slug: "escape-classic",
    nameEn: "Escape Classic",
    nameAr: "إسكيب كلاسيك",
    taglineEn: "Warm amber, worn like late sun on skin.",
    taglineAr: "عنبر دافئ، كأنه آخر ضوء الشمس على البشرة.",
    familyEn: "Amber · Woody",
    familyAr: "عنبري · خشبي",
    descriptionEn:
      "The first Lumira. A slow, golden scent built around amber and oak, softened with a breath of vanilla. It opens bright with bergamot and pink pepper, then settles close to the skin for the rest of the day.",
    descriptionAr:
      "أول عطور لوميرا. عطر ذهبي هادئ مبني على العنبر وخشب البلوط، تلطّفه لمسة من الفانيليا. يبدأ مشرقاً بالبرغموت والفلفل الوردي، ثم يستقر قريباً من البشرة طوال اليوم.",
    notesEn: { top: ["Bergamot", "Pink pepper"], heart: ["Saffron", "Orange blossom"], base: ["Amber", "Oak", "Vanilla"] },
    notesAr: { top: ["برغموت", "فلفل وردي"], heart: ["زعفران", "زهر البرتقال"], base: ["عنبر", "خشب البلوط", "فانيليا"] },
    liquidColor: "#d9822b",
    featured: true,
    images: ["/products/amber-studio.webp", "/products/amber-water.webp"],
  },
  {
    slug: "escape-water",
    nameEn: "Escape Water",
    nameAr: "إسكيب ووتر",
    taglineEn: "A cold swim at the edge of the Red Sea.",
    taglineAr: "سباحة باردة على حافة البحر الأحمر.",
    familyEn: "Aquatic · Fresh",
    familyAr: "مائي · منعش",
    descriptionEn:
      "Salt, citrus and clean musk. Escape Water is the feeling of stepping out of the sea into the shade: sharp and bright at first, then soft, mineral and calm.",
    descriptionAr:
      "ملح وحمضيات ومسك نظيف. إسكيب ووتر هو إحساس الخروج من البحر إلى الظل: حاد ومشرق في البداية، ثم ناعم وهادئ.",
    notesEn: { top: ["Sea salt", "Lemon", "Mint"], heart: ["Lavender", "Water lily"], base: ["White musk", "Driftwood"] },
    notesAr: { top: ["ملح البحر", "ليمون", "نعناع"], heart: ["لافندر", "زنبق الماء"], base: ["مسك أبيض", "خشب البحر"] },
    liquidColor: "#2a8fd6",
    featured: true,
    images: ["/products/blue-studio.webp", "/products/blue-water.webp"],
  },
  {
    slug: "escape-mist",
    nameEn: "Escape Mist",
    nameAr: "إسكيب ميست",
    taglineEn: "Green tea, pear and morning linen.",
    taglineAr: "شاي أخضر وكمثرى وكتان الصباح.",
    familyEn: "Green · Musky",
    familyAr: "أخضر · مسكي",
    descriptionEn:
      "The quiet one. A pale, airy scent of green tea and pear over soft linen musk, made for slow mornings and long days that need a little calm.",
    descriptionAr:
      "الأهدأ بينهم. عطر خفيف من الشاي الأخضر والكمثرى فوق مسك الكتان الناعم، لصباحات هادئة وأيام طويلة.",
    notesEn: { top: ["Pear", "Green tea"], heart: ["Jasmine", "Fig leaf"], base: ["Linen musk", "Cedar"] },
    notesAr: { top: ["كمثرى", "شاي أخضر"], heart: ["ياسمين", "ورق التين"], base: ["مسك الكتان", "أرز"] },
    liquidColor: "#e6dc9a",
    featured: true,
    images: ["/products/clear-studio.webp", "/products/clear-water.webp"],
  },
];

const sizes = [
  { sizeMl: 50, price: 1250, stock: 40 },
  { sizeMl: 100, price: 1950, stock: 25 },
];

for (const [i, p] of catalogue.entries()) {
  const existing = await db.select().from(s.products).where(eq(s.products.slug, p.slug)).get();
  if (existing) {
    console.log(`• ${p.nameEn} already exists, skipped`);
    continue;
  }
  const { images, ...fields } = p;
  const [row] = await db
    .insert(s.products)
    .values({ ...fields, status: "active", sortOrder: i })
    .returning();
  await db.insert(s.variants).values(
    sizes.map((v, j) => ({
      ...v,
      productId: row.id,
      sku: `LUM-${p.slug.split("-")[1].toUpperCase()}-${v.sizeMl}`,
      sortOrder: j,
    })),
  );
  await db.insert(s.productImages).values(
    images.map((url, j) => ({
      productId: row.id,
      url,
      altEn: `${p.nameEn} by Lumira`,
      altAr: `${p.nameAr} من لوميرا`,
      sortOrder: j,
    })),
  );
  console.log(`✓ ${p.nameEn}`);
}

for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
  await db.insert(s.settings).values({ key, value }).onConflictDoNothing();
}

const email = (process.env.ADMIN_EMAIL ?? "admin@lumira.local").toLowerCase();
const admin = await db.select().from(s.admins).where(eq(s.admins.email, email)).get();
if (!admin) {
  const password = process.env.ADMIN_PASSWORD ?? randomBytes(9).toString("base64url");
  await db.insert(s.admins).values({ email, name: "Lumira", passwordHash: await hashPassword(password) });
  console.log(`✓ Admin created: ${email}${process.env.ADMIN_PASSWORD ? "" : `  password: ${password}`}`);
}
console.log("Seed complete.");
