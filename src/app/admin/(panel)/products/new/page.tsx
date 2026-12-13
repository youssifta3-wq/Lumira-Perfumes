import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { ProductEditor } from "@/components/admin/ProductEditor";

export const metadata = { title: "New product" };

export default function NewProduct() {
  return (
    <>
      <Link href="/admin/products" className="mb-6 inline-block text-sm text-muted hover:text-accent">
        ← Products
      </Link>
      <PageHeader eyebrow="New" title="Add a product" />
      <ProductEditor />
    </>
  );
}
