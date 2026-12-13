import { NextResponse, type NextRequest } from "next/server";
import { verifySession, ADMIN_COOKIE } from "@/lib/session";
import { LOCALES, DEFAULT_LOCALE } from "@/lib/i18n";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Convenience redirect if someone visits /en/admin or /ar/admin directly.
  const localizedAdmin = /^\/(en|ar)(\/admin(?:\/.*)?)$/.exec(pathname);
  if (localizedAdmin) {
    const url = req.nextUrl.clone();
    url.pathname = localizedAdmin[2];
    return NextResponse.redirect(url);
  }

  // Admin: optimistic check. Every admin page and action verifies again on the server.
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") return NextResponse.next();
    const ok = await verifySession(req.cookies.get(ADMIN_COOKIE)?.value);
    if (!ok) return NextResponse.redirect(new URL("/admin/login", req.url));
    return NextResponse.next();
  }

  // Storefront: every page lives under /en or /ar.
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return NextResponse.next();

  const saved = req.cookies.get("lumira_locale")?.value;
  const accept = req.headers.get("accept-language") ?? "";
  const locale =
    saved && (LOCALES as readonly string[]).includes(saved)
      ? saved
      : /^\s*ar\b/i.test(accept)
        ? "ar"
        : DEFAULT_LOCALE;
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|uploads|products|brand|favicon.ico|icon|apple-icon|robots.txt|sitemap.xml|.*\\..*).*)"],
};
