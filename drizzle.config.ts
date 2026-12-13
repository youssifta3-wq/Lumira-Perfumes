import { defineConfig } from "drizzle-kit";
import { loadLocalEnv } from "./scripts/env";

loadLocalEnv();

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: process.env.DATABASE_AUTH_TOKEN?.trim() ? "turso" : "sqlite",
  dbCredentials: {
    url: process.env.DATABASE_URL?.trim() || "file:./data/lumira.db",
    authToken: process.env.DATABASE_AUTH_TOKEN?.trim() || undefined,
  } as { url: string },
});
