import "server-only";
import { db, schema as s } from "@/db";
import { DEFAULT_SETTINGS, type AllSettings } from "./settings-defaults";

export async function getSettings(): Promise<AllSettings> {
  const rows = await db.select().from(s.settings);
  const out = structuredClone(DEFAULT_SETTINGS) as AllSettings;
  for (const r of rows) {
    if (r.key in out) Object.assign(out[r.key as keyof AllSettings], r.value as object);
  }
  return out;
}

export async function saveSetting<K extends keyof AllSettings>(key: K, value: AllSettings[K]) {
  await db
    .insert(s.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: s.settings.key, set: { value } });
}

export function shippingFee(settings: AllSettings, governorate: string, subtotal: number) {
  const sh = settings.shipping;
  if (sh.freeOver > 0 && subtotal >= sh.freeOver) return 0;
  return sh.rates[governorate] ?? sh.default;
}
