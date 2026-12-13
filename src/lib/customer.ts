import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { passwordVersion } from "./password";
import { CUSTOMER_COOKIE, signCustomer, verifyCustomer } from "./session";

async function isHttpsRequest() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  const host = h.get("host") ?? "";
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return false;
  return process.env.NODE_ENV === "production";
}

export async function createCustomerSession(customerId: number, passwordHash: string) {
  (await cookies()).set(CUSTOMER_COOKIE, await signCustomer({ customerId, v: passwordVersion(passwordHash) }), {
    httpOnly: true,
    secure: await isHttpsRequest(),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
}

export async function destroyCustomerSession() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

export const getCustomer = cache(async () => {
  const session = await verifyCustomer((await cookies()).get(CUSTOMER_COOKIE)?.value);
  if (!session) return null;
  const c = await db.select().from(s.customers).where(eq(s.customers.id, session.customerId)).get();
  if (!c) return null;
  if (!session.v || session.v !== passwordVersion(c.passwordHash)) return null;
  const { passwordHash: _omit, ...safe } = c;
  void _omit;
  return safe;
});

export type SafeCustomer = NonNullable<Awaited<ReturnType<typeof getCustomer>>>;
