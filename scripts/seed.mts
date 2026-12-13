/**
 * Seeds the starter Lumira catalogue (first run only), default settings and the first admin account.
 * Safe to re-run on Railway restarts: once seeded, deleted starter products are never re-created,
 * and existing settings or admins are left untouched.
 *   ADMIN_EMAIL=you@yourdomain.com ADMIN_PASSWORD=... npm run db:seed
 */
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { count, eq } from "drizzle-orm";
import * as s from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { DEFAULT_SETTINGS } from "../src/lib/settings-defaults";
import { ensureSqliteDir, loadLocalEnv } from "./env";

loadLocalEnv();
const url = process.env.DATABASE_URL?.trim() || "file:./data/lumira.db";
ensureSqliteDir(url);

const client = createClient({
  url,
  authToken: process.env.DATABASE_AUTH_TOKEN?.trim() || undefined,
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

const seedMarker = await db.select().from(s.settings).where(eq(s.settings.key, "seed_done")).get();
const [{ n: existingProducts }] = await db.select({ n: count() }).from(s.products);
const skipCatalogue = process.env.SEED_CATALOGUE === "false";

if (!seedMarker && existingProducts === 0 && !skipCatalogue) {
  for (const [i, p] of catalogue.entries()) {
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
}

await db.insert(s.settings).values({ key: "seed_done", value: true }).onConflictDoNothing();

for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
  await db.insert(s.settings).values({ key, value }).onConflictDoNothing();
}

const targetEmail = (process.env.ADMIN_EMAIL?.trim() || "admin").toLowerCase();
const targetPassword = process.env.ADMIN_PASSWORD?.trim() || "admin123";
const existingAdmins = await db.select({ id: s.admins.id, email: s.admins.email }).from(s.admins);

if (existingAdmins.length === 0) {
  await db.insert(s.admins).values({
    email: targetEmail,
    name: "Lumira",
    passwordHash: await hashPassword(targetPassword),
  });
  console.log(`✓ Admin created: ${targetEmail}`);
} else if (
  existingAdmins.length === 1 &&
  existingAdmins[0].email === "admin@lumira.local" &&
  targetEmail !== "admin@lumira.local"
) {
  // Upgrade legacy auto-seeded admin@lumira.local account to the requested admin credentials.
  await db
    .update(s.admins)
    .set({ email: targetEmail, passwordHash: await hashPassword(targetPassword) })
    .where(eq(s.admins.id, existingAdmins[0].id));
  console.log(`✓ Admin updated: ${targetEmail}`);
}
console.log("Seed complete.");
