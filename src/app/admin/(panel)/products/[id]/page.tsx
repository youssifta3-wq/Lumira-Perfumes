import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductById } from "@/lib/catalog";
import { getAdmin, requireAdmin } from "@/lib/auth";
import { PageHeader, ProductStatusBadge } from "@/components/admin/ui";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { deleteProduct } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";

export async function generateMetadata({ params }: PageProps<"/admin/products/[id]">) {
  if (!(await getAdmin())) return { title: "Product" };
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return { title: "Product" };
  const p = await getProductById(numId);
  return { title: p?.nameEn ?? "Product" };
}

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();
  const p = await getProductById(numId);
  if (!p) notFound();
  return (
    <>
      <Link href="/admin/products" className="mb-6 inline-block text-sm text-muted hover:text-accent">
        ← Products
      </Link>
      <PageHeader
        eyebrow={sp.created ? "Created" : "Edit"}
        title={p.nameEn}
        actions={
          <>
            <ProductStatusBadge status={p.status} />
            {p.status === "active" && (
              <a href={`/en/product/${p.slug}`} target="_blank" rel="noreferrer" className="text-sm text-muted hover:text-accent">
                View in store ↗
              </a>
            )}
          </>
        }
      />
      <ProductEditor product={p} />
      <form action={deleteProduct} className="mt-16 border-t border-line pt-8">
        <input type="hidden" name="id" value={p.id} />
        <p className="mb-3 text-sm text-muted">
          Removing a product that has orders archives it instead, so your order history stays complete.
        </p>
        <ConfirmButton message={`Remove ${p.nameEn} from the store?`}>Remove product</ConfirmButton>
      </form>
    </>
  );
}
