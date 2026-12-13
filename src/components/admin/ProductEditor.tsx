"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { useActionForm } from "@/lib/use-action-form";
import { saveProduct, uploadImage, type ProductFormState } from "@/app/admin/actions";
import type { ProductWithRelations } from "@/lib/catalog";
import { slugify } from "@/lib/format";

type VariantRow = { key: string; id?: number; sizeMl: string; price: string; compareAtPrice: string; stock: string; sku: string };
type ImageRow = { key: string; id?: number; url: string; altEn: string; altAr: string };

const k = () => Math.random().toString(36).slice(2);

export function ProductEditor({ product }: { product?: ProductWithRelations }) {
  const [state, onSubmit, pending] = useActionForm<ProductFormState>(saveProduct, null);
  const [nameEn, setNameEn] = useState(product?.nameEn ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [color, setColor] = useState(product?.liquidColor ?? "#d9822b");
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants.map((v) => ({
      key: k(),
      id: v.id,
      sizeMl: String(v.sizeMl),
      price: String(v.price),
      compareAtPrice: v.compareAtPrice ? String(v.compareAtPrice) : "",
      stock: String(v.stock),
      sku: v.sku,
    })) ?? [{ key: k(), sizeMl: "50", price: "", compareAtPrice: "", stock: "0", sku: "" }],
  );
  const [images, setImages] = useState<ImageRow[]>(
    product?.images.map((i) => ({ key: k(), id: i.id, url: i.url, altEn: i.altEn, altAr: i.altAr })) ?? [],
  );
  const [uploading, startUpload] = useTransition();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const fe = state?.fieldErrors ?? {};

  const variantsJson = JSON.stringify(
    variants.map((v) => ({
      ...(v.id ? { id: v.id } : {}),
      sizeMl: Number(v.sizeMl) || 0,
      price: Number(v.price) || 0,
      compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
      stock: Number(v.stock) || 0,
      sku: v.sku,
    })),
  );
  const imagesJson = JSON.stringify(images.map((im) => ({ id: im.id, url: im.url, altEn: im.altEn, altAr: im.altAr })));

  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    setUploadError(null);
    startUpload(async () => {
      for (const f of Array.from(files).slice(0, 8)) {
        const fd = new FormData();
        fd.set("file", f);
        const res = await uploadImage(fd);
        if (res.url) setImages((im) => [...im, { key: k(), url: res.url!, altEn: nameEn ? `${nameEn} by Lumira` : "", altAr: "" }]);
        else setUploadError(res.error ?? "Upload failed.");
      }
    });
  };

  const move = <T,>(arr: T[], i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= arr.length) return arr;
    const c = [...arr];
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="variants" value={variantsJson} />
      <input type="hidden" name="images" value={imagesJson} />

      <div className="flex flex-col gap-6">
        <Panel title="Name and story">
          <div className="grid gap-6 md:grid-cols-2">
            <F label="Name (English)" error={fe.nameEn}>
              <input
                name="nameEn"
                value={nameEn}
                onChange={(e) => {
                  setNameEn(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                className="field"
                required
              />
            </F>
            <F label="الاسم (عربي)" error={fe.nameAr} rtl>
              <input name="nameAr" defaultValue={product?.nameAr} className="field" dir="rtl" required />
            </F>
            <F label="Tagline (English)">
              <input name="taglineEn" defaultValue={product?.taglineEn} className="field" maxLength={200} />
            </F>
            <F label="السطر التعريفي" rtl>
              <input name="taglineAr" defaultValue={product?.taglineAr} className="field" dir="rtl" maxLength={200} />
            </F>
            <F label="Description (English)">
              <textarea name="descriptionEn" defaultValue={product?.descriptionEn} rows={5} className="field resize-y" />
            </F>
            <F label="الوصف" rtl>
              <textarea name="descriptionAr" defaultValue={product?.descriptionAr} rows={5} className="field resize-y" dir="rtl" />
            </F>
          </div>
        </Panel>

        <Panel title="Notes" hint="Separate notes with commas.">
          <div className="grid gap-6 md:grid-cols-2">
            <F label="Family (e.g. Amber · Woody)">
              <input name="familyEn" defaultValue={product?.familyEn} className="field" />
            </F>
            <F label="العائلة" rtl>
              <input name="familyAr" defaultValue={product?.familyAr} className="field" dir="rtl" />
            </F>
            {(["top", "heart", "base"] as const).map((tier) => (
              <div key={tier} className="contents">
                <F label={`${tier[0].toUpperCase() + tier.slice(1)} notes`}>
                  <input name={`notesEn.${tier}`} defaultValue={product?.notesEn[tier].join(", ")} className="field" />
                </F>
                <F label={{ top: "النفحات العليا", heart: "نفحات القلب", base: "نفحات القاعدة" }[tier]} rtl>
                  <input name={`notesAr.${tier}`} defaultValue={product?.notesAr[tier].join("، ")} className="field" dir="rtl" />
                </F>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Sizes, prices and stock" hint="Prices in Egyptian pounds.">
          {fe.variants && <p className="mb-4 text-sm text-rose-500">{fe.variants}</p>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-[0.95rem]">
              <thead className="text-xs tracking-[0.15em] text-muted uppercase">
                <tr>
                  <th className="pb-2 font-normal">Size (ml)</th>
                  <th className="pb-2 font-normal">Price</th>
                  <th className="pb-2 font-normal">Was (optional)</th>
                  <th className="pb-2 font-normal">Stock</th>
                  <th className="pb-2 font-normal">SKU</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {variants.map((v, i) => (
                  <tr key={v.key} className="border-t border-line">
                    {(["sizeMl", "price", "compareAtPrice", "stock"] as const).map((f) => (
                      <td key={f} className="py-2 pe-3">
                        <input
                          type="number"
                          min={0}
                          value={v[f]}
                          onChange={(e) => setVariants((vs) => vs.map((x) => (x.key === v.key ? { ...x, [f]: e.target.value } : x)))}
                          className="h-10 w-full rounded-lg border border-line bg-transparent px-3 tabular-nums outline-none focus:border-accent"
                          required={f !== "compareAtPrice"}
                        />
                      </td>
                    ))}
                    <td className="py-2 pe-3">
                      <input
                        value={v.sku}
                        onChange={(e) => setVariants((vs) => vs.map((x) => (x.key === v.key ? { ...x, sku: e.target.value } : x)))}
                        className="h-10 w-full rounded-lg border border-line bg-transparent px-3 outline-none focus:border-accent"
                      />
                    </td>
                    <td className="py-2 text-end whitespace-nowrap">
                      <button type="button" onClick={() => setVariants((vs) => move(vs, i, -1))} className="px-1.5 text-muted hover:text-ink" aria-label="Move up">
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => setVariants((vs) => vs.filter((x) => x.key !== v.key))}
                        className="px-1.5 text-muted hover:text-rose-500"
                        aria-label="Remove size"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => setVariants((vs) => [...vs, { key: k(), sizeMl: "", price: "", compareAtPrice: "", stock: "0", sku: "" }])}
            className="mt-4 h-9 rounded-full border border-line-strong px-4 text-sm hover:border-ink"
          >
            + Add size
          </button>
        </Panel>
      </div>

      <div className="flex flex-col gap-6">
        <Panel title="Publishing">
          <div className="flex flex-col gap-5">
            <F label="Status">
              <select name="status" defaultValue={product?.status ?? "draft"} className="field">
                <option value="active">Live in the store</option>
                <option value="draft">Draft (hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </F>
            <label className="flex items-center gap-3">
              <input type="checkbox" name="featured" defaultChecked={product?.featured ?? true} className="size-4 accent-[var(--accent)]" />
              Show in the home page scent picker
            </label>
            <F label="Order in the collection (lower comes first)">
              <input name="sortOrder" type="number" defaultValue={product?.sortOrder ?? 0} className="field" />
            </F>
            <F label="Link" error={fe.slug}>
              <div className="flex items-baseline gap-1">
                <span className="text-sm text-muted">/product/</span>
                <input
                  name="slug"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setSlugTouched(true);
                  }}
                  className="field"
                />
              </div>
            </F>
          </div>
        </Panel>

        <Panel title="Juice colour" hint="Used for the scent swatch dot and hero glow.">
          <div className="flex items-center gap-4">
            <input type="color" name="liquidColor" value={color} onChange={(e) => setColor(e.target.value)} className="size-14 cursor-pointer rounded-lg border border-line bg-transparent" />
            <div
              className="h-14 flex-1 rounded-lg"
              style={{ background: `linear-gradient(90deg, ${color}, ${color}55)`, boxShadow: "inset 0 -10px 20px rgba(0,0,0,.2)" }}
            />
            <span className="text-sm text-muted tabular-nums uppercase">{color}</span>
          </div>
        </Panel>

        <Panel title="Photos" hint="The first photo is the cover; the second shows on hover.">
          <div className="grid grid-cols-3 gap-3">
            {images.map((im, i) => (
              <div key={im.key} className="group relative aspect-[4/5] overflow-hidden rounded-lg bg-bg-2">
                <Image src={im.url} alt="" fill sizes="160px" className="object-cover" />
                {i === 0 && <span className="absolute start-2 top-2 rounded-full bg-bg/85 px-2 text-xs">Cover</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/60 p-2 text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <button type="button" onClick={() => setImages((a) => move(a, i, -1))} aria-label="Move earlier">
                    ←
                  </button>
                  <button type="button" onClick={() => setImages((a) => a.filter((x) => x.key !== im.key))} aria-label="Remove photo">
                    ✕
                  </button>
                  <button type="button" onClick={() => setImages((a) => move(a, i, 1))} aria-label="Move later">
                    →
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onFiles(e.dataTransfer.files);
              }}
              className="flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong text-sm text-muted hover:border-ink hover:text-ink"
            >
              {uploading ? "Uploading…" : (
                <>
                  <span className="text-2xl">+</span>Add photos
                </>
              )}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              onFiles(e.target.files);
              e.target.value = "";
            }}
          />
          {uploadError && <p className="mt-3 text-sm text-rose-500">{uploadError}</p>}
        </Panel>

        <div className="sticky bottom-4 z-10 flex items-center gap-4 rounded-xl border border-line bg-bg/90 p-4 backdrop-blur">
          <button className="h-11 flex-1 rounded-full bg-ink text-bg transition-colors hover:bg-accent hover:text-on-accent disabled:opacity-50" disabled={pending || uploading}>
            {pending ? "Saving…" : product ? "Save changes" : "Create product"}
          </button>
          {state?.savedAt && !pending && <span className="text-sm text-emerald-500">Saved ✓</span>}
          {state?.error && <span className="text-sm text-rose-500">{state.error}</span>}
        </div>
      </div>
    </form>
  );
}

function Panel({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface/60 p-5">
      <h2 className="text-[0.78rem] tracking-[0.2em] text-muted uppercase">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function F({ label, error, rtl, children }: { label: string; error?: string; rtl?: boolean; children: React.ReactNode }) {
  return (
    <label className="block" dir={rtl ? "rtl" : undefined}>
      <span className="text-sm text-muted">{label}</span>
      {children}
      {error && <span className="mt-1 block text-sm text-rose-500">{error}</span>}
    </label>
  );
}
