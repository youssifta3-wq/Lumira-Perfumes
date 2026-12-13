"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** True after hydration; avoids mismatches for values that only exist in the browser (theme, saved bag). */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
