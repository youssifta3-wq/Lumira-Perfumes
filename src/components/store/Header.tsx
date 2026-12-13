"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import { Wordmark } from "@/components/brand/Wordmark";
import { useLocale } from "@/components/Providers";
import { cartCount, useCart } from "@/lib/cart-store";
import { useHydrated } from "@/lib/use-hydrated";
import { useWishlist } from "@/lib/wishlist-store";
import { SearchIcon, SearchOverlay } from "./SearchOverlay";

export function Header({ announcement }: { announcement: string }) {
  const { locale, t } = useLocale();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  // The menu closes itself on navigation: it is only open for the path it was opened on.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menu = menuPath === pathname;
  const lines = useCart((s) => s.lines);
  const setOpen = useCart((s) => s.setOpen);
  const hydrated = useHydrated();
  const count = hydrated ? cartCount(lines) : 0;
  const wishCount = useWishlist((s) => s.items.length);
  const [searchOpen, setSearchOpen] = useState(false);
  const [me, setMe] = useState<{ name: string } | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => alive && setMe(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  const other = locale === "ar" ? "en" : "ar";
  const switchHref = pathname.replace(/^\/(en|ar)(?=\/|$)/, `/${other}`) || `/${other}`;
  const nav = [
    { href: `/${locale}/shop`, label: t.nav.shop },
    { href: `/${locale}/story`, label: t.nav.story },
  ];

  return (
    <>
      {announcement && (
        <div className="relative z-50 overflow-hidden bg-inverse text-inverse-ink">
          <div className="marquee flex w-max gap-16 whitespace-nowrap py-2 text-[0.72rem] tracking-[0.2em] uppercase [html[lang=ar]_&]:text-sm [html[lang=ar]_&]:tracking-normal">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="flex items-center gap-16" aria-hidden={i > 0}>
                {announcement}
                <span className="inline-block size-1 rotate-45 bg-current opacity-60" />
              </span>
            ))}
          </div>
        </div>
      )}
      <header
        className={`sticky top-0 z-40 transition-[background-color,backdrop-filter,border-color] duration-500 ${
          scrolled || menu ? "border-b border-line bg-bg/80 backdrop-blur-xl" : "border-b border-transparent"
        }`}
      >
        <div className="mx-auto grid h-[4.5rem] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-5 md:px-10">
          <nav className="flex items-center gap-8">
            <button
              type="button"
              className="flex items-center gap-3 md:hidden"
              onClick={() => setMenuPath(menu ? null : pathname)}
              aria-expanded={menu}
              aria-label={menu ? t.nav.close : t.nav.menu}
            >
              <span className="relative block h-3 w-6">
                <span className={`absolute inset-x-0 top-0 h-px bg-current transition-transform duration-500 ${menu ? "translate-y-1.5 rotate-45" : ""}`} />
                <span className={`absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-500 ${menu ? "-translate-y-1.5 -rotate-45" : ""}`} />
              </span>
            </button>
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`link-underline hidden text-[0.8rem] tracking-[0.22em] uppercase md:inline [html[lang=ar]_&]:text-base [html[lang=ar]_&]:tracking-normal ${
                  pathname.startsWith(n.href) ? "text-accent" : ""
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <Link href={`/${locale}`} aria-label={t.nav.homeAria} className="block text-ink transition-opacity hover:opacity-80">
            <Wordmark className="h-8 w-auto md:h-9" />
          </Link>

          <div className="flex items-center justify-end gap-0.5 md:gap-1.5">
            <Link
              href={switchHref}
              onClick={() => (document.cookie = `lumira_locale=${other};path=/;max-age=31536000`)}
              className="hidden h-10 items-center rounded-full px-3 text-[0.95rem] transition-colors hover:text-accent sm:flex"
              lang={other}
            >
              {t.lang.switchTo}
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex size-10 items-center justify-center rounded-full transition-colors hover:text-accent"
              aria-label={t.search.open}
            >
              <SearchIcon />
            </button>
            <Link
              href={`/${locale}/wishlist`}
              className="relative hidden size-10 items-center justify-center rounded-full transition-colors hover:text-accent sm:flex"
              aria-label={t.nav.wishlist}
            >
              <svg viewBox="0 0 24 24" className="size-[19px]" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
                <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
              </svg>
              {hydrated && wishCount > 0 && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent" />}
            </Link>
            <Link
              href={`/${locale}/account`}
              className="hidden size-10 items-center justify-center rounded-full transition-colors hover:text-accent sm:flex"
              aria-label={me ? t.account.welcome(me.name) : t.nav.account}
              title={me ? t.account.welcome(me.name) : t.nav.account}
            >
              <svg viewBox="0 0 24 24" className="size-[19px]" fill={me ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.3" aria-hidden>
                <circle cx="12" cy="8.5" r="3.5" />
                <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" fill="none" />
              </svg>
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="group relative flex h-10 items-center gap-2 rounded-full px-3 transition-colors hover:text-accent"
              aria-label={`${t.nav.bag} (${count})`}
            >
              <BagIcon />
              <span className="hidden text-[0.8rem] tracking-[0.22em] uppercase md:inline [html[lang=ar]_&]:text-base [html[lang=ar]_&]:tracking-normal">
                {t.nav.bag}
              </span>
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    className="grid size-5 place-items-center rounded-full bg-accent text-[0.7rem] text-on-accent tabular-nums"
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-bg px-6 pt-5 pb-10 md:hidden"
          >
            <div className="flex h-[3.25rem] items-center justify-between border-b border-line pb-3">
              <Link href={`/${locale}`} onClick={() => setMenuPath(null)} aria-label={t.nav.homeAria}>
                <Wordmark className="h-8 w-auto" />
              </Link>
              <button
                type="button"
                onClick={() => setMenuPath(null)}
                aria-label={t.nav.close}
                className="flex size-10 items-center justify-center rounded-full border border-line-strong text-ink"
              >
                <span aria-hidden>✕</span>
              </button>
            </div>
            <nav className="my-auto flex flex-col gap-2 py-6">
              {[
                { href: `/${locale}`, label: t.nav.home },
                ...nav,
                { href: `/${locale}/wishlist`, label: t.nav.wishlist },
                { href: `/${locale}/account`, label: t.nav.account },
                { href: `/${locale}/contact`, label: t.nav.contact },
              ].map((n, i) => (
                <motion.div
                  key={n.href}
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 + i * 0.07, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link href={n.href} onClick={() => setMenuPath(null)} className="font-display block py-1 text-4xl">
                    {n.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="flex items-center justify-between border-t border-line pt-6">
              <Link
                href={switchHref}
                onClick={() => {
                  document.cookie = `lumira_locale=${other};path=/;max-age=31536000`;
                  setMenuPath(null);
                }}
                className="text-lg"
                lang={other}
              >
                {t.lang.switchTo}
              </Link>
              <ThemeToggle withLabel />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLocale();
  const hydrated = useHydrated();
  const maskId = useId();
  const dark = hydrated ? resolvedTheme === "dark" : true;
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="flex h-10 items-center gap-2 rounded-full px-2.5 transition-colors hover:text-accent"
      aria-label={t.theme.toggle}
      title={t.theme.toggle}
    >
      <span className="relative block size-[18px]">
        {/* Sun/moon morph: a disc with a sliding shadow */}
        <svg viewBox="0 0 24 24" className="size-full overflow-visible">
          <mask id={maskId}>
            <rect x="-4" y="-4" width="32" height="32" fill="white" />
            <circle cx={dark ? 17 : 30} cy={dark ? 7 : -6} r="7" fill="black" style={{ transition: "all .6s cubic-bezier(.16,1,.3,1)" }} />
          </mask>
          <circle cx="12" cy="12" r={dark ? 8 : 5} fill="currentColor" mask={`url(#${maskId})`} style={{ transition: "r .6s cubic-bezier(.16,1,.3,1)" }} />
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" style={{ opacity: dark ? 0 : 1, transition: "opacity .4s", transformOrigin: "12px 12px" }}>
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i * Math.PI) / 4;
              return <line key={i} x1={12 + Math.cos(a) * 8} y1={12 + Math.sin(a) * 8} x2={12 + Math.cos(a) * 10} y2={12 + Math.sin(a) * 10} />;
            })}
          </g>
        </svg>
      </span>
      {withLabel && <span className="text-lg">{dark ? t.theme.light : t.theme.dark}</span>}
    </button>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[19px]" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M5 8h14l-1 12H6L5 8Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}
