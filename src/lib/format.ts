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
