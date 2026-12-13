"use client";

import { useEffect, useRef, useState } from "react";
import { useActionForm } from "@/lib/use-action-form";
import { saveCoupon } from "@/app/admin/extra-actions";

const input = "h-10 w-full rounded-lg border border-line bg-transparent px-3 outline-none focus:border-accent";

export type CouponInit = {
  id: number;
  code: string;
  type: "percent" | "fixed";
  value: number;
  freeShipping: boolean;
  minSubtotal: number;
  usageLimit: number | null;
  onePerCustomer: boolean;
  startsAt: string;
  endsAt: string;
  active: boolean;
  note: string;
};

export function CouponForm({ initial, onDone }: { initial?: CouponInit; onDone?: () => void }) {
  const [state, onSubmit, pending] = useActionForm(saveCoupon, null);
  const [type, setType] = useState(initial?.type ?? "percent");
  const formRef = useRef<HTMLFormElement>(null);
  const saved = state?.savedAt;
  useEffect(() => {
    if (!saved) return;
    if (!initial) formRef.current?.reset();
    onDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <L label="Code">
        <input name="code" required defaultValue={initial?.code} placeholder="WELCOME10" className={`${input} uppercase tracking-wider`} />
      </L>
      <L label="Discount type">
        <select name="type" value={type} onChange={(e) => setType(e.target.value as "percent" | "fixed")} className={input}>
          <option value="percent">Percent off</option>
          <option value="fixed">Fixed EGP off</option>
        </select>
      </L>
      <L label={type === "percent" ? "Percent (0–100)" : "Amount (EGP)"}>
        <input name="value" type="number" min={0} max={type === "percent" ? 100 : undefined} defaultValue={initial?.value ?? 10} className={input} />
      </L>
      <L label="Minimum bag (EGP, 0 = none)">
        <input name="minSubtotal" type="number" min={0} defaultValue={initial?.minSubtotal ?? 0} className={input} />
      </L>
      <L label="Total uses (empty = unlimited)">
        <input name="usageLimit" type="number" min={1} defaultValue={initial?.usageLimit ?? ""} className={input} />
      </L>
      <L label="Starts (Cairo date, optional)">
        <input name="startsAt" type="date" defaultValue={initial?.startsAt} className={input} />
      </L>
      <L label="Ends (Cairo date, optional)">
        <input name="endsAt" type="date" defaultValue={initial?.endsAt} className={input} />
      </L>
      <L label="Note (only you see it)">
        <input name="note" defaultValue={initial?.note} placeholder="Instagram giveaway" className={input} />
      </L>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm sm:col-span-2 lg:col-span-4">
        <Check name="freeShipping" label="Free shipping too" defaultChecked={initial?.freeShipping} />
        <Check name="onePerCustomer" label="Once per phone number" defaultChecked={initial?.onePerCustomer} />
        <Check name="active" label="Active" defaultChecked={initial?.active ?? true} />
        <span className="flex-1" />
        {state?.error && <span className="text-rose-600 dark:text-rose-300">{state.error}</span>}
        {state?.ok && !state.error && <span className="text-emerald-600 dark:text-emerald-300">Saved</span>}
        <button disabled={pending} className="h-10 rounded-full bg-ink px-6 text-bg hover:bg-accent hover:text-on-accent disabled:opacity-60">
          {pending ? "Saving…" : initial ? "Save changes" : "Create code"}
        </button>
      </div>
    </form>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted">{label}</span>
      {children}
    </label>
  );
}

function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 accent-[var(--color-accent)]" />
      {label}
    </label>
  );
}

export function CouponRowEditor({ c }: { c: CouponInit }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} className="h-9 rounded-full border border-line px-4 text-sm hover:border-ink">
        {open ? "Close" : "Edit"}
      </button>
      {open && (
        <div className="basis-full pt-4">
          <CouponForm initial={c} onDone={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}
