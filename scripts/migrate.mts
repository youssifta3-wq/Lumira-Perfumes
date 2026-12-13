import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { ensureSqliteDir, loadLocalEnv } from "./env";

loadLocalEnv();
const url = process.env.DATABASE_URL?.trim() || "file:./data/lumira.db";
ensureSqliteDir(url);

const client = createClient({
  url,
  authToken: process.env.DATABASE_AUTH_TOKEN?.trim() || undefined,
});

if (url.startsWith("file:")) {
  await client.execute("PRAGMA journal_mode = WAL;");
  await client.execute("PRAGMA foreign_keys = ON;");
  await client.execute("PRAGMA busy_timeout = 5000;");
}

await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
console.log("Database is up to date.");
