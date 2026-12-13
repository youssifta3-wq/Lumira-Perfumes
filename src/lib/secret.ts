import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const globalForSecret = globalThis as unknown as { lumiraSecret?: string };

function secretFilePath(): string {
  const url = process.env.DATABASE_URL?.trim() || "file:./data/lumira.db";
  if (url.startsWith("file:")) {
    const filePath = url.slice("file:".length).split("?")[0];
    if (filePath && filePath !== ":memory:") {
      return path.join(path.dirname(path.resolve(/* turbopackIgnore: true */ process.cwd(), filePath)), ".session-secret");
    }
  }
  return path.join(/* turbopackIgnore: true */ process.cwd(), "data", ".session-secret");
}

/**
 * Returns the signing secret for cookies and order tokens.
 * Uses SESSION_SECRET env var when configured (32+ chars), otherwise auto-generates
 * and persists a strong random secret on the persistent data volume so deploys never 500.
 */
export function getSigningSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) return envSecret;

  if (globalForSecret.lumiraSecret) return globalForSecret.lumiraSecret;

  const file = secretFilePath();
  try {
    if (existsSync(/* turbopackIgnore: true */ file)) {
      const stored = readFileSync(/* turbopackIgnore: true */ file, "utf8").trim();
      if (stored.length >= 32) {
        globalForSecret.lumiraSecret = stored;
        return stored;
      }
    }
    const generated = randomBytes(48).toString("hex");
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(/* turbopackIgnore: true */ file, generated, { encoding: "utf8", mode: 0o600 });
    globalForSecret.lumiraSecret = generated;
    return generated;
  } catch {
    // Fallback if filesystem is read-only (e.g. during build or stateless preview).
    const fallback = randomBytes(48).toString("hex");
    globalForSecret.lumiraSecret = fallback;
    return fallback;
  }
}
