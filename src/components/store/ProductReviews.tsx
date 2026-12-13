"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import { Stars } from "@/components/store/Stars";
import { submitReview } from "@/app/[lang]/product/[slug]/actions";
import { useActionForm } from "@/lib/use-action-form";
import { formatDate } from "@/lib/format";

export type ReviewView = { id: number; name: string; rating: number; body: string; verified: boolean; createdAt: string };

export function ProductReviews({
  productId,
  reviews,
  avg,
  count,
  distribution,
}: {
  productId: number;
  reviews: ReviewView[];
  avg: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const dist = ([5, 4, 3, 2, 1] as const).map((n) => ({ n, c: distribution[n] ?? 0 }));

  return (
    <section id="reviews" className="mx-auto mt-32 max-w-[1440px] scroll-mt-28 px-5 md:px-10">
      <div className="grid gap-14 md:grid-cols-[1fr_1.6fr] md:gap-24">
        <div className="flex flex-col gap-6 md:sticky md:top-28 md:self-start">
          <h2 className="font-display text-[clamp(2.2rem,4vw,3.6rem)]">{t.reviews.title}</h2>
          {count > 0 ? (
            <>
              <div className="flex items-end gap-4">
                <span className="font-sans text-6xl leading-none tabular-nums">{avg.toFixed(1)}</span>
                <div className="flex flex-col gap-1 pb-1">
                  <Stars value={avg} size="size-5" className="text-accent" />
                  <span className="text-sm text-muted">{t.reviews.basedOn(count)}</span>
                </div>
              </div>
              <ul className="flex flex-col gap-2 text-sm">
                {dist.map(({ n, c }) => (
                  <li key={n} className="flex items-center gap-3">
                    <span className="w-3 tabular-nums text-muted">{n}</span>
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full bg-accent" style={{ width: `${count ? (c / count) * 100 : 0}%` }} />
                    </span>
                    <span className="w-6 text-end tabular-nums text-muted">{c}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="max-w-sm text-muted">{t.reviews.none}</p>
          )}
          <button type="button" onClick={() => setOpen((o) => !o)} className="btn btn-ghost self-start" aria-expanded={open}>
            {t.reviews.write}
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <ReviewForm productId={productId} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {reviews.length === 0 && <li className="py-10 text-muted">{t.reviews.none}</li>}
          {reviews.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 py-8">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <Stars value={r.rating} className="text-accent" />
                <span className="font-medium">{r.name}</span>
                {r.verified && <span className="eyebrow !text-[0.7rem] text-accent">{t.reviews.verified}</span>}
                <span className="ms-auto text-sm text-muted">{formatDate(new Date(r.createdAt), locale, false)}</span>
              </div>
              <p className="max-w-2xl whitespace-pre-line leading-relaxed text-ink-2">{r.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ReviewForm({ productId }: { productId: number }) {
  const { t } = useLocale();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [state, onSubmit, pending] = useActionForm(submitReview, null);
  if (state?.ok) return <p className="rounded-[2px] bg-surface p-6 text-ink-2">{t.reviews.thanks}</p>;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 pt-2">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating || ""} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <fieldset>
        <legend className="text-sm text-muted">{t.reviews.rating}</legend>
        <div className="mt-2 flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n}/5`}
              aria-pressed={rating === n}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="p-1 text-accent transition-transform hover:scale-110"
            >
              <svg viewBox="0 0 20 20" className="size-7" aria-hidden>
                <path
                  d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z"
                  fill="currentColor"
                  fillOpacity={(hover || rating) >= n ? 1 : 0.2}
                />
              </svg>
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="text-sm text-muted">{t.reviews.name}</span>
        <input name="name" autoComplete="given-name" className="field" maxLength={60} />
      </label>
      <label className="block">
        <span className="text-sm text-muted">{t.reviews.body}</span>
        <textarea name="body" rows={4} className="field resize-y" maxLength={2000} />
      </label>
      {state?.error && (
        <p className="text-sm text-[#c2553f]" role="alert">
          {t.reviews.errors[state.error]}
        </p>
      )}
      <button disabled={pending} className="btn btn-primary self-start">
        {pending ? "…" : t.reviews.submit}
      </button>
    </form>
  );
}
