"use client";

import { motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import { sendMessage } from "@/app/[lang]/contact/actions";
import { useActionForm } from "@/lib/use-action-form";

export function ContactForm() {
  const { t } = useLocale();
  const [state, onSubmit, pending] = useActionForm(sendMessage, null);
  if (state?.ok)
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2px] bg-surface p-10">
        <svg viewBox="0 0 20 20" className="mb-6 size-6 text-accent" fill="currentColor" aria-hidden>
          <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z" />
        </svg>
        <p className="font-display text-3xl">{t.contact.sent}</p>
      </motion.div>
    );
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <L label={t.contact.name}>
        <input name="name" autoComplete="name" required className="field" />
      </L>
      <div className="grid gap-8 sm:grid-cols-2">
        <L label={t.contact.phone}>
          <input name="phone" type="tel" inputMode="tel" dir="ltr" className="field rtl:text-right" />
        </L>
        <L label={t.contact.email}>
          <input name="email" type="email" dir="ltr" className="field rtl:text-right" />
        </L>
      </div>
      <L label={t.contact.topic}>
        <select name="topic" className="field" defaultValue="general">
          {Object.entries(t.contact.topics).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </L>
      <L label={t.contact.message}>
        <textarea name="message" rows={5} required className="field resize-y" maxLength={3000} />
      </L>
      {state?.error && (
        <p className="text-sm text-[#c2553f]" role="alert">
          {t.contact.errors[state.error]}
        </p>
      )}
      <button disabled={pending} className="btn btn-primary self-start">
        {pending ? "…" : t.contact.send}
      </button>
    </form>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}
