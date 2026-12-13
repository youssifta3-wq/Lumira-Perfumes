"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "@/components/Providers";
import { changeCustomerPassword, signIn, signUp, updateProfile } from "@/app/[lang]/account/actions";
import { useActionForm } from "@/lib/use-action-form";
import { GOVERNORATES } from "@/lib/governorates";

export function AuthForms({ next }: { next: string }) {
  const { t } = useLocale();
  const [mode, setMode] = useState<"in" | "up">("in");
  return (
    <div className="rounded-[2px] bg-surface p-6 md:p-10">
      <div className="mb-10 flex gap-2 rounded-full border border-line p-1">
        {(["in", "up"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`h-11 flex-1 rounded-full transition-colors ${mode === m ? "bg-ink text-bg" : "hover:text-accent"}`}
          >
            {m === "in" ? t.account.signIn : t.account.signUp}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={mode} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
          {mode === "in" ? <SignInForm next={next} /> : <SignUpForm next={next} />}
        </motion.div>
      </AnimatePresence>
      <p className="mt-8 text-center text-sm text-muted">
        {mode === "in" ? t.account.noAccount : t.account.haveAccount}{" "}
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="link-underline text-ink">
          {mode === "in" ? t.account.signUp : t.account.signIn}
        </button>
      </p>
    </div>
  );
}

function SignInForm({ next }: { next: string }) {
  const { locale, t } = useLocale();
  const [state, onSubmit, pending] = useActionForm(signIn, null);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7">
      <input type="hidden" name="lang" value={locale} />
      <input type="hidden" name="next" value={next} />
      <L label={t.account.phone}>
        <input name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required className="field rtl:text-right" />
      </L>
      <L label={t.account.password}>
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </L>
      {state?.error && <Err>{t.account.errors[state.error]}</Err>}
      <button disabled={pending} className="btn btn-primary">
        {pending ? "…" : t.account.signIn}
      </button>
    </form>
  );
}

function SignUpForm({ next }: { next: string }) {
  const { locale, t } = useLocale();
  const [state, onSubmit, pending] = useActionForm(signUp, null);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7">
      <input type="hidden" name="lang" value={locale} />
      <input type="hidden" name="next" value={next} />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <L label={t.account.name}>
        <input name="name" autoComplete="name" required className="field" />
      </L>
      <L label={t.account.phone}>
        <input name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required className="field rtl:text-right" />
      </L>
      <L label={t.account.email}>
        <input name="email" type="email" autoComplete="email" dir="ltr" className="field rtl:text-right" />
      </L>
      <L label={t.account.newPassword}>
        <input name="password" type="password" autoComplete="new-password" minLength={8} required className="field" />
      </L>
      {state?.error && <Err>{t.account.errors[state.error]}</Err>}
      <button disabled={pending} className="btn btn-primary">
        {pending ? "…" : t.account.signUp}
      </button>
    </form>
  );
}

export function ProfileForm({
  me,
}: {
  me: { name: string; email: string; governorate: string; city: string; address: string };
}) {
  const { locale, t } = useLocale();
  const [state, onSubmit, pending] = useActionForm(updateProfile, null);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7">
      <L label={t.account.name}>
        <input name="name" defaultValue={me.name} required className="field" />
      </L>
      <L label={t.account.email}>
        <input name="email" type="email" defaultValue={me.email} dir="ltr" className="field rtl:text-right" />
      </L>
      <p className="eyebrow mt-2">{t.account.address}</p>
      <L label={t.checkout.governorate}>
        <select name="governorate" defaultValue={me.governorate} className="field">
          <option value="">{t.checkout.choose}</option>
          {GOVERNORATES.map((g) => (
            <option key={g.code} value={g.code}>
              {g[locale]}
            </option>
          ))}
        </select>
      </L>
      <L label={t.checkout.city}>
        <input name="city" defaultValue={me.city} className="field" />
      </L>
      <L label={t.checkout.address}>
        <input name="address" defaultValue={me.address} className="field" />
      </L>
      {state?.error && <Err>{t.account.errors[state.error]}</Err>}
      <div className="flex items-center gap-4">
        <button disabled={pending} className="btn btn-ghost">
          {t.account.save}
        </button>
        {state?.ok && !pending && <span className="text-sm text-emerald-600 dark:text-emerald-400">✓ {t.account.saved}</span>}
      </div>
    </form>
  );
}

export function CustomerPasswordForm() {
  const { t } = useLocale();
  const [state, onSubmit, pending] = useActionForm(changeCustomerPassword, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="mt-12 flex flex-col gap-6 border-t border-line pt-10">
      <h3 className="eyebrow">{t.account.changePassword}</h3>
      <L label={t.account.currentPassword}>
        <input name="current" type="password" autoComplete="current-password" required className="field" />
      </L>
      <L label={t.account.newPassword}>
        <input name="next" type="password" autoComplete="new-password" minLength={8} required className="field" />
      </L>
      {state?.error && <Err>{t.account.errors[state.error]}</Err>}
      <div className="flex items-center gap-4">
        <button disabled={pending} className="btn btn-ghost">
          {pending ? "…" : t.account.updatePassword}
        </button>
        {state?.ok && !pending && <span className="text-sm text-emerald-600 dark:text-emerald-400">✓ {t.account.passwordUpdated}</span>}
      </div>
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

function Err({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm text-[#c2553f]" role="alert">
      {children}
    </p>
  );
}
