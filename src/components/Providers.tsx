"use client";

import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";
import { createContext, useContext, type ReactNode } from "react";
import { getDict, type Dict, type Locale } from "@/lib/i18n";

type LocaleCtx = { locale: Locale; t: Dict };
const Ctx = createContext<LocaleCtx | null>(null);

export function useLocale() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLocale outside provider");
  return v;
}

export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange={false}>
      <MotionConfig reducedMotion="user">
        <Ctx value={{ locale, t: getDict(locale) }}>{children}</Ctx>
      </MotionConfig>
    </ThemeProvider>
  );
}
