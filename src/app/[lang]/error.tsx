"use client";

import { useEffect } from "react";
import { useLocale } from "@/components/Providers";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLocale();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="mx-auto flex min-h-[60dvh] max-w-[1440px] flex-col items-start justify-center gap-8 px-5 py-24 md:px-10">
      <h1 className="font-display text-[clamp(2.6rem,6vw,5rem)] leading-none">{t.errorPage.title}</h1>
      <p className="max-w-md text-lg text-ink-2">{t.errorPage.body}</p>
      {error.digest && (
        <p className="text-xs text-muted">
          {t.errorPage.ref}: <span dir="ltr">{error.digest}</span>
        </p>
      )}
      <button onClick={reset} className="btn btn-primary">{t.errorPage.retry}</button>
    </section>
  );
}
