"use client";

import { useState } from "react";

/** Two-step button: first click asks, second click submits. No browser dialogs. */
export function ConfirmButton({
  children,
  message,
  confirmLabel = "Yes, remove",
  cancelLabel = "Keep it",
  name,
  value,
  compact = false,
}: {
  children: React.ReactNode;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  name?: string;
  value?: string;
  compact?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  const h = compact ? "h-9 px-4" : "h-10 px-5";
  if (!armed)
    return (
      <button type="button" onClick={() => setArmed(true)} className={`${h} rounded-full border border-rose-500/40 text-sm text-rose-600 hover:bg-rose-500/10 dark:text-rose-300`}>
        {children}
      </button>
    );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm">{message}</span>
      <button name={name} value={value} className={`${h} rounded-full bg-rose-600 text-sm text-white hover:bg-rose-700`}>
        {confirmLabel}
      </button>
      <button type="button" onClick={() => setArmed(false)} className={`${h} rounded-full border border-line text-sm`}>
        {cancelLabel}
      </button>
    </div>
  );
}
