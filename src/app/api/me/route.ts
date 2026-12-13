import { getCustomer } from "@/lib/customer";

export const dynamic = "force-dynamic";

/** Lets the (statically rendered) header show whether a customer is signed in. */
export async function GET() {
  const me = await getCustomer();
  return Response.json(me ? { name: me.name } : null, { headers: { "Cache-Control": "private, no-store" } });
}
