import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { passwordVersion } from "./password";
import { signSession, verifySession, ADMIN_COOKIE } from "./session";

export async function createAdminSession(adminId: number, passwordHash: string) {
  const token = await signSession({ adminId, v: passwordVersion(passwordHash) });
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroyAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

/** Returns the signed-in admin, or null. Verifies the signature, existence, and password version. */
export const getAdmin = cache(async () => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  const admin = await db
    .select({ id: s.admins.id, email: s.admins.email, name: s.admins.name, passwordHash: s.admins.passwordHash })
    .from(s.admins)
    .where(eq(s.admins.id, session.adminId))
    .get();
  if (!admin) return null;
  if (!session.v || session.v !== passwordVersion(admin.passwordHash)) return null;
  return { id: admin.id, email: admin.email, name: admin.name };
});

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
