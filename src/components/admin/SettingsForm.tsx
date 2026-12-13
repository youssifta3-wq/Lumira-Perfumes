"use client";

import { useEffect, useRef } from "react";
import { useActionForm } from "@/lib/use-action-form";
import { changePassword, saveSettings } from "@/app/admin/actions";
import type { AllSettings } from "@/lib/settings-defaults";
import { GOVERNORATES } from "@/lib/governorates";

const input = "h-10 w-full rounded-lg border border-line bg-transparent px-3 outline-none focus:border-accent";

export function SettingsForm({ settings }: { settings: AllSettings }) {
  const [state, onSubmit, pending] = useActionForm(saveSettings, null);
  const sh = settings.shipping;
  const st = settings.store;
  return (
    <form onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <section className="rounded-xl border border-line bg-surface/60 p-5">
        <h2 className="text-[0.78rem] tracking-[0.2em] text-muted uppercase">Shipping fees (EGP)</h2>
        <p className="mt-1 text-sm text-muted">Leave a governorate empty to use the default fee.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <L label="Default fee">
            <input name="default" type="number" min={0} defaultValue={sh.default} className={input} />
          </L>
          <L label="Free shipping from (0 = never)">
            <input name="freeOver" type="number" min={0} defaultValue={sh.freeOver} className={input} />
          </L>
        </div>
        <div className="mt-5 grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {GOVERNORATES.map((g) => (
            <L key={g.code} label={g.en}>
              <input name={`rate.${g.code}`} type="number" min={0} defaultValue={sh.rates[g.code] ?? ""} placeholder={String(sh.default)} className={input} />
            </L>
          ))}
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <L label="Delivery time (English)">
            <input name="etaEn" defaultValue={sh.etaEn} className={input} />
          </L>
          <L label="مدة التوصيل" rtl>
            <input name="etaAr" defaultValue={sh.etaAr} className={input} dir="rtl" />
          </L>
        </div>
      </section>

      <div className="flex flex-col gap-6">
        <section className="rounded-xl border border-line bg-surface/60 p-5">
          <h2 className="text-[0.78rem] tracking-[0.2em] text-muted uppercase">Store</h2>
          <div className="mt-5 flex flex-col gap-4">
            <L label="Announcement bar (English)">
              <input name="announcementEn" defaultValue={st.announcementEn} className={input} />
            </L>
            <L label="شريط الإعلان" rtl>
              <input name="announcementAr" defaultValue={st.announcementAr} className={input} dir="rtl" />
            </L>
            <L label="WhatsApp number (e.g. 01012345678 or 201012345678)">
              <input name="whatsapp" defaultValue={st.whatsapp} placeholder="201012345678" className={input} inputMode="tel" />
            </L>
            <L label="Instagram link (optional)">
              <input name="instagram" defaultValue={st.instagram} placeholder="https://www.instagram.com/yourhandle" className={input} type="url" />
            </L>
          </div>
        </section>
        <div className="flex flex-wrap items-center gap-4">
          <button disabled={pending} className="h-11 flex-1 rounded-full bg-ink text-bg hover:bg-accent hover:text-on-accent disabled:opacity-50">
            {pending ? "Saving…" : "Save settings"}
          </button>
          {state?.ok && !pending && <span className="text-sm text-emerald-500">Saved ✓</span>}
          {state?.error && !pending && <span className="text-sm text-rose-500">{state.error}</span>}
        </div>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, onSubmit, pending] = useActionForm(changePassword, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="rounded-xl border border-line bg-surface/60 p-5">
      <h2 className="text-[0.78rem] tracking-[0.2em] text-muted uppercase">Change password</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <L label="Current password">
          <input name="current" type="password" autoComplete="current-password" className={input} required />
        </L>
        <L label="New password (10+ characters)">
          <input name="next" type="password" autoComplete="new-password" minLength={10} className={input} required />
        </L>
      </div>
      <div className="mt-5 flex items-center gap-4">
        <button disabled={pending} className="h-10 rounded-full border border-line-strong px-5 text-sm hover:border-ink">
          {pending ? "Updating…" : "Update password"}
        </button>
        {state?.ok && <span className="text-sm text-emerald-500">Password updated ✓</span>}
        {state?.error && <span className="text-sm text-rose-500">{state.error}</span>}
      </div>
    </form>
  );
}

function L({ label, rtl, children }: { label: string; rtl?: boolean; children: React.ReactNode }) {
  return (
    <label className="block" dir={rtl ? "rtl" : undefined}>
      <span className="mb-1 block text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}
