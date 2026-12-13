import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductById } from "@/lib/catalog";
import { PageHeader, ProductStatusBadge } from "@/components/admin/ui";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { deleteProduct } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";

export async function generateMetadata({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const p = await getProductById(Number(id));
  return { title: p?.nameEn ?? "Product" };
}

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const p = await getProductById(Number(id));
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
              <a href={`/en/product/${p.slug}`} target="_blank" className="text-sm text-muted hover:text-accent">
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
