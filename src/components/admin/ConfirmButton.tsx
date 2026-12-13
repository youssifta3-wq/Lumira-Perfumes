"use client";

import { useState } from "react";

/** Two-step button: first click asks, second click submits. No browser dialogs. */
export function ConfirmButton({ children, message }: { children: React.ReactNode; message: string }) {
  const [armed, setArmed] = useState(false);
  if (!armed)
    return (
      <button type="button" onClick={() => setArmed(true)} className="h-10 rounded-full border border-rose-500/40 px-5 text-sm text-rose-600 hover:bg-rose-500/10 dark:text-rose-300">
        {children}
      </button>
    );
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm">{message}</span>
      <button className="h-10 rounded-full bg-rose-600 px-5 text-sm text-white hover:bg-rose-700">Yes, remove</button>
      <button type="button" onClick={() => setArmed(false)} className="h-10 rounded-full border border-line px-5 text-sm">
        Keep it
      </button>
    </div>
  );
}
