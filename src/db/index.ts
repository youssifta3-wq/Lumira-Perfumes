import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { lumiraClient?: ReturnType<typeof createClient> };

const client =
  globalForDb.lumiraClient ??
  createClient({
    url: process.env.DATABASE_URL ?? "file:./data/lumira.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
if (process.env.NODE_ENV !== "production") globalForDb.lumiraClient = client;

export const db = drizzle(client, { schema });
export { schema };
