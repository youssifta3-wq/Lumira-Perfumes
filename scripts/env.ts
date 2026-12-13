import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Loads `.env.local` and `.env` for CLI scripts (`db:migrate`, `db:seed`, `drizzle-kit`)
 * without overriding variables already set in the environment (e.g. on Railway).
 */
export function loadLocalEnv() {
  for (const file of [".env.local", ".env"]) {
    const full = path.resolve(process.cwd(), file);
    if (!existsSync(full)) continue;
    const text = readFileSync(full, "utf8");
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      if (!key || process.env[key] !== undefined) continue;
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }
}

/** Ensures the parent directory exists when DATABASE_URL points to a local SQLite file. */
export function ensureSqliteDir(url: string) {
  if (!url.startsWith("file:")) return;
  const filePath = url.slice("file:".length).split("?")[0];
  if (!filePath || filePath === ":memory:") return;
  const dir = path.dirname(path.resolve(process.cwd(), filePath));
  mkdirSync(dir, { recursive: true });
}
