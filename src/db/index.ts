import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

type LibsqlClient = ReturnType<typeof createClient>;
type DbInstance = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  lumiraClient?: LibsqlClient;
  lumiraDb?: DbInstance;
};

function getDb(): DbInstance {
  if (globalForDb.lumiraDb) return globalForDb.lumiraDb;
  const url = process.env.DATABASE_URL?.trim() || "file:./data/lumira.db";
  const client = createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN?.trim() || undefined,
  });
  if (url.startsWith("file:")) {
    void client
      .executeMultiple("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;")
      .catch((e) => console.error("SQLite PRAGMA init failed:", e));
  }
  const instance = drizzle(client, { schema });
  globalForDb.lumiraClient = client;
  globalForDb.lumiraDb = instance;
  return instance;
}

/** Lazily initialized so `next build` never tries to open SQLite before runtime volumes are mounted. */
export const db: DbInstance = new Proxy({} as DbInstance, {
  get(_target, prop) {
    const inst = getDb();
    const val = Reflect.get(inst, prop, inst);
    return typeof val === "function" ? val.bind(inst) : val;
  },
});

export { schema };
