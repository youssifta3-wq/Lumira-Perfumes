import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { mkdirSync } from "node:fs";

mkdirSync("data", { recursive: true });
const client = createClient({
  url: process.env.DATABASE_URL ?? "file:./data/lumira.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});
await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
console.log("Database is up to date.");
