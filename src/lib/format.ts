import type { Locale } from "./i18n";

export function formatPrice(amount: number, locale: Locale) {
  // Western digits in both languages, as Egyptian shoppers expect on prices.
  const n = new Intl.NumberFormat("en-EG", { maximumFractionDigits: 0 }).format(amount);
  return locale === "ar" ? `${n} ج.م` : `EGP ${n}`;
}

export function formatNumber(n: number, locale: Locale) {
  void locale;
  return new Intl.NumberFormat("en-EG").format(n);
}

export function formatDate(d: Date, locale: Locale = "en", withTime = true) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Cairo",
  }).format(d);
}

/** Normalises Egyptian mobile numbers to 01XXXXXXXXX, accepting Arabic digits and +20. */
export function normalizeEgyptPhone(raw: string): string | null {
  const ascii = raw
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[^\d+]/g, "");
  let n = ascii;
  if (n.startsWith("+20")) n = "0" + n.slice(3);
  else if (n.startsWith("0020")) n = "0" + n.slice(4);
  else if (n.startsWith("20") && n.length === 12) n = "0" + n.slice(2);
  return /^01[0125]\d{8}$/.test(n) ? n : null;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Normalises an Egyptian or international WhatsApp number into a https://wa.me/... link. */
export function whatsappUrl(raw: string): string | null {
  const digits = raw
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/\D/g, "");
  if (!digits) return null;
  let intl = digits;
  if (intl.startsWith("00")) intl = intl.slice(2);
  if (/^01[0125]\d{8}$/.test(intl)) intl = `20${intl.slice(1)}`;
  return intl.length >= 8 ? `https://wa.me/${intl}` : null;
}

/** Public site base URL with trailing slashes stripped (supports Railway's auto-injected RAILWAY_PUBLIC_DOMAIN). */
export function siteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? process.env.SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (raw) return raw;
  const railway = (process.env.RAILWAY_PUBLIC_DOMAIN ?? "").trim().replace(/\/+$/, "");
  if (railway) return `https://${railway}`;
  return "http://localhost:3000";
}

/** Escapes JSON-LD safely for inline <script type="application/ld+json">. */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

/** Formats a Date as YYYY-MM-DD in Africa/Cairo timezone. */
export function cairoDayKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Converts a YYYY-MM-DD date entered in Africa/Cairo time (DST-aware) to a UTC Date. */
export function cairoDateToUtc(ymd: string, endOfDay = false): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return null;
  const [, y, mo, day] = m.map(Number);
  const h = endOfDay ? 23 : 0;
  const mi = endOfDay ? 59 : 0;
  const se = endOfDay ? 59 : 0;
  // Probe UTC timestamp and adjust by actual Africa/Cairo offset on that date (handles EET +2 and EEST +3).
  const guess = Date.UTC(y, mo - 1, day, h, mi, se);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(new Date(guess))
    .reduce<Record<string, number>>((acc, p) => {
      if (p.type !== "literal") acc[p.type] = Number(p.value);
      return acc;
    }, {});
  const asCairo = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  const offsetMs = asCairo - guess;
  return new Date(guess - offsetMs);
}
