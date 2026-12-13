import Image from "next/image";
import Link from "next/link";
import { getAllProductsForAdmin } from "@/lib/catalog";
import { requireAdmin } from "@/lib/auth";
import { AdminButton, PageHeader, ProductStatusBadge, egp } from "@/components/admin/ui";
import { updateStock } from "@/app/admin/actions";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  await requireAdmin();
  const products = await getAllProductsForAdmin();
  return (
    <>
      <PageHeader
        eyebrow={`${products.length} ${products.length === 1 ? "product" : "products"}`}
        title="Products"
        actions={<AdminButton href="/admin/products/new">+ New product</AdminButton>}
      />
      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong px-6 py-20 text-center">
          <p className="font-display text-3xl">No products yet</p>
          <p className="mt-2 text-muted">Add your first scent to open the store.</p>
          <div className="mt-6">
            <AdminButton href="/admin/products/new">+ New product</AdminButton>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          {products.map((p) => {
            const stock = p.variants.reduce((a, v) => a + v.stock, 0);
            return (
              <article key={p.id} className="grid gap-5 rounded-xl border border-line bg-surface/60 p-4 md:grid-cols-[88px_1.2fr_2fr_auto] md:items-center">
                <Link href={`/admin/products/${p.id}`} className="relative aspect-[4/5] w-[88px] overflow-hidden rounded-lg bg-bg-2">
                  {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="88px" className="object-cover" />}
                </Link>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: p.liquidColor }} />
                    <Link href={`/admin/products/${p.id}`} className="font-display text-2xl hover:text-accent">
                      {p.nameEn}
                    </Link>
                  </div>
                  <p className="text-muted" dir="rtl" lang="ar">
                    {p.nameAr}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <ProductStatusBadge status={p.status} />
                    {p.featured && <span className="text-xs text-muted">Featured</span>}
                    <span className={`text-sm ${stock === 0 ? "text-rose-500" : "text-muted"}`}>{stock} in stock</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {p.variants.length === 0 && <p className="text-sm text-muted">No sizes yet</p>}
                  {p.variants.map((v) => (
                    <form key={v.id} action={updateStock} className="flex items-center gap-3 text-[0.95rem]">
                      <input type="hidden" name="variantId" value={v.id} />
                      <span className="w-16 tabular-nums">{v.sizeMl} ml</span>
                      <span className="w-28 text-muted tabular-nums">{egp(v.price)}</span>
                      <label className="flex items-center gap-2">
                        <span className="text-sm text-muted">Stock</span>
                        <input
                          name="stock"
                          type="number"
                          min={0}
                          defaultValue={v.stock}
                          className={`h-9 w-20 rounded-lg border bg-transparent px-2 text-center tabular-nums outline-none focus:border-accent ${
                            v.stock === 0 ? "border-rose-500/50" : v.stock <= 5 ? "border-amber-500/50" : "border-line"
                          }`}
                        />
                      </label>
                      <button className="h-9 rounded-full border border-line px-3 text-sm hover:border-ink">Save</button>
                    </form>
                  ))}
                </div>
                <div className="flex gap-2 md:flex-col md:items-end">
                  <AdminButton href={`/admin/products/${p.id}`} variant="ghost">
                    Edit
                  </AdminButton>
                  {p.status === "active" && (
                    <a href={`/en/product/${p.slug}`} target="_blank" rel="noreferrer" className="px-2 text-sm text-muted hover:text-accent">
                      View ↗
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
