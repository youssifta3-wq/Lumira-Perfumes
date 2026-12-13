"use client";

import { useTheme } from "next-themes";
import { useHydrated } from "@/lib/use-hydrated";

export function AdminThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const dark = hydrated ? resolvedTheme === "dark" : true;
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="rounded-full border border-line px-2.5 py-0.5 text-xs hover:border-ink"
      aria-label="Switch theme"
    >
      {dark ? "Dark" : "Light"}
    </button>
  );
}
