# Lumira · perfume store

The Lumira website in two parts:

1. **The store** (`/en`, `/ar`): an editorial home page, a shop with instant search, filters (family, size, price, in stock) and sorting, product pages with a zoomable gallery, notes and customer reviews, a wishlist, the bag and cash-on-delivery checkout with discount codes. Customers can create an account (order history, saved address, faster checkout) or check out as guests and track an order with its code and phone number. FAQ, shipping and returns, privacy, terms and a contact form. English and Arabic (right-to-left), dark and light mode, sitemap, robots and product data for Google.
2. **The admin** (`/admin`): sales overview, orders (confirm, ship, deliver, cancel, return, with notes, a timeline and CSV export), products (add, edit, remove, photos, sizes, prices, stock), customers (accounts and guests together, with what each has spent), discount codes, review moderation, contact-form inbox, shipping fees per governorate and store settings.

New orders and contact messages can ping you on Telegram and by email (see `.env.example`).

Payment is cash on delivery only.

## Run it on your computer

Needs Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local        # then set ADMIN_PASSWORD
npm run setup                     # creates the database, the three Escape scents and your admin login
npm run dev
```

Open http://localhost:3000 for the store and http://localhost:3000/admin for the admin.

## How it's built

| Part | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, server actions), React 19, TypeScript |
| Styling | Tailwind CSS 4 with the brand palette as tokens (`src/app/globals.css`) |
| Type | Lancelot (English display), Aref Ruqaa (Arabic display), Zain (body and interface) |
| Motion | motion (Framer Motion) for page reveals, the hero and the gallery |
| Data | SQLite through Drizzle ORM and libSQL; the same code runs on Turso in the cloud |
| Admin login | scrypt password hashes, signed HTTP-only cookie, every admin page and action re-checks the session |

Stock is reserved inside a transaction when an order is placed, so two people can't buy the last bottle. Cancelling or returning an order puts the stock back, and cancelling gives back the discount-code use. Prices are always recalculated on the server.

## Changing the brand

- Colours: the `:root` and `.dark` blocks at the top of `src/app/globals.css`.
- Copy in both languages: `src/lib/i18n.ts`.
- Products, prices, stock, photos, shipping fees and the announcement bar: from the admin, no code needed.

## Deploying on Railway

1. Create a new Railway project from this GitHub repo. Railway automatically detects `railway.toml` and builds the `Dockerfile`.
2. Attach a **Volume** to the service mounted at **`/app/data`** (stores both `lumira.db` and uploaded product photos across redeploys). Keep **replicas = 1** while using SQLite.
3. Add these environment variables in Railway:
   - `SESSION_SECRET` — 32+ random characters (`openssl rand -base64 32`)
   - `NEXT_PUBLIC_SITE_URL` — your live Railway or custom domain (e.g. `https://lumira.com`, no trailing slash)
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD` — your admin login for first boot
   - Optional: `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`, or `SMTP_*` + `ORDER_NOTIFY_EMAIL` for instant order & contact alerts
4. Railway will probe `/api/health`, run migrations and first-boot seed automatically, and route traffic once healthy.
5. Sign in to `/admin/settings` after deploy to set your real **WhatsApp number**, **Instagram URL**, shipping rates, and announcement bar, and review product prices/stock in `/admin/products`.

For a serverless host (such as Vercel), point `DATABASE_URL` at a Turso database and move photo uploads to object storage first (`src/app/admin/actions.ts → uploadImage`).
