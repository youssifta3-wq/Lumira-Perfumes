import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE = "lumira_admin";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set (32+ characters).");
    return new TextEncoder().encode("dev-only-secret-change-me-dev-only-secret");
  }
  return new TextEncoder().encode(s);
}

export async function signSession(payload: { adminId: number; v?: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<{ adminId: number; v?: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.k !== "c" && typeof payload.adminId === "number"
      ? { adminId: payload.adminId, v: typeof payload.v === "string" ? payload.v : undefined }
      : null;
  } catch (e) {
    if (process.env.NODE_ENV === "production" && e instanceof Error && e.message.includes("SESSION_SECRET")) {
      console.error(e.message);
    }
    return null;
  }
}

export const CUSTOMER_COOKIE = "lumira_customer";

export async function signCustomer(payload: { customerId: number; v?: string }) {
  return new SignJWT({ ...payload, k: "c" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("60d")
    .sign(secret());
}

export async function verifyCustomer(token: string | undefined): Promise<{ customerId: number; v?: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.k === "c" && typeof payload.customerId === "number"
      ? { customerId: payload.customerId, v: typeof payload.v === "string" ? payload.v : undefined }
      : null;
  } catch (e) {
    if (process.env.NODE_ENV === "production" && e instanceof Error && e.message.includes("SESSION_SECRET")) {
      console.error(e.message);
    }
    return null;
  }
}
