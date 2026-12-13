import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { Symbol } from "@/components/brand/Symbol";
import { Reveal } from "@/components/store/Reveal";
import { getDict, isLocale } from "@/lib/i18n";
import { formatDate, formatPrice } from "@/lib/format";
import { governorateName } from "@/lib/governorates";
import { getCustomer } from "@/lib/customer";
import { getAdmin } from "@/lib/auth";
import { verifyOrderToken } from "@/lib/order-token";
import type { OrderStatus } from "@/db/schema";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

const FLOW: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];

export default async function OrderPage({ params, searchParams }: PageProps<"/[lang]/order/[code]">) {
  const { lang, code } = await params;
  if (!isLocale(lang)) notFound();
  if (!/^LM-[A-Z0-9]{6}$/.test(code)) notFound();
  const sp = await searchParams;
  const token = typeof sp.k === "string" ? sp.k : undefined;

  const t = getDict(lang);
  const order = await db.select().from(s.orders).where(eq(s.orders.code, code)).get();
  if (!order) notFound();

  const hasValidToken = verifyOrderToken(order.code, order.phone, token);
  if (!hasValidToken) {
    const [customer, admin] = await Promise.all([getCustomer(), getAdmin()]);
    const ownsOrder = !!customer && (customer.id === order.customerId || customer.phone === order.phone);
    if (!ownsOrder && !admin) {
      redirect(`/${lang}/track?code=${encodeURIComponent(order.code)}`);
    }
  }

  const items = await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, order.id)).orderBy(asc(s.orderItems.id));
  const productIds = items.map((i) => i.productId).filter((id): id is number => id != null);
  const products = productIds.length
    ? await db.select({ id: s.products.id, nameAr: s.products.nameAr }).from(s.products).where(inArray(s.products.id, productIds))
    : [];
  const nameFor = (i: (typeof items)[number]) =>
    lang === "ar" ? (products.find((p) => p.id === i.productId)?.nameAr ?? i.name) : i.name;
  const step = FLOW.indexOf(order.status);
  const maskedPhone = order.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1 •••• $2");

  return (
    <div className="mx-auto max-w-4xl px-5 pt-16 md:pt-24">
      <div className="flex flex-col items-center text-center">
        <Reveal>
          <Symbol className="mb-8 h-20 w-auto text-accent" />
        </Reveal>
        <p className="eyebrow mb-4">{t.order.thanks}</p>
        <h1 className="font-display text-[clamp(3rem,7vw,5.6rem)] leading-none">{t.order.placed}</h1>
        <p className="mt-6 max-w-lg text-lg text-muted">{t.order.body}</p>
      </div>

      <div className="mt-14 grid gap-px overflow-hidden rounded-[2px] bg-line sm:grid-cols-3">
        <Cell k={t.order.number} v={order.code} mono />
        <Cell k={t.order.status} v={t.order.statuses[order.status]} />
        <Cell k={t.order.total} v={formatPrice(order.total, lang)} />
      </div>

      {order.status !== "cancelled" && order.status !== "returned" && (
        <ol className="mt-12 grid grid-cols-4 gap-2">
          {FLOW.map((st, i) => (
            <li key={st} className="flex flex-col gap-3">
              <span className={`h-[3px] rounded-full ${i <= step ? "bg-accent" : "bg-line"}`} />
              <span className={`text-sm ${i <= step ? "text-ink" : "text-muted"}`}>{t.order.statuses[st]}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-14 grid gap-10 md:grid-cols-[1.3fr_1fr]">
        <ul className="divide-y divide-line border-y border-line">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-4">
              <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-[2px] bg-bg-2">
                {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-display text-xl">{nameFor(i)}</p>
                <p className="text-sm text-muted">
                  {i.sizeMl} {t.ml} × {i.quantity}
                </p>
              </div>
              <span className="tabular-nums">{formatPrice(i.unitPrice * i.quantity, lang)}</span>
            </li>
          ))}
          <li className="flex justify-between py-3 text-muted">
            <span>{t.cart.subtotal}</span>
            <span className="tabular-nums">{formatPrice(order.subtotal, lang)}</span>
          </li>
          {order.discount > 0 && (
            <li className="flex justify-between py-3 text-emerald-700 dark:text-emerald-400">
              <span>
                {t.coupon.discount}
                {order.couponCode && (
                  <>
                    {" "}
                    · <span dir="ltr">{order.couponCode}</span>
                  </>
                )}
              </span>
              <span className="tabular-nums">−{formatPrice(order.discount, lang)}</span>
            </li>
          )}
          <li className="flex justify-between py-3 text-muted">
            <span>{t.cart.shipping}</span>
            <span className="tabular-nums">{order.shipping ? formatPrice(order.shipping, lang) : t.cart.free}</span>
          </li>
          <li className="flex justify-between py-4 text-lg font-medium">
            <span>{t.order.total}</span>
            <span className="tabular-nums">{formatPrice(order.total, lang)}</span>
          </li>
        </ul>
        <div className="flex flex-col gap-2">
          <p className="eyebrow mb-2">{t.order.shipTo}</p>
          <p className="font-display text-2xl">{order.customerName}</p>
          <p className="text-muted">
            {order.address}
            <br />
            {order.city}, {governorateName(order.governorate, lang)}
          </p>
          <p className="text-muted" dir="ltr">{maskedPhone}</p>
          <p className="mt-2 text-sm text-muted">{formatDate(order.createdAt, lang)}</p>
        </div>
      </div>

      <div className="mt-16 text-center">
        <Link href={`/${lang}/shop`} className="btn btn-ghost">
          {t.order.keepShopping}
        </Link>
      </div>
    </div>
  );
}

function Cell({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="bg-surface p-6">
      <p className="text-sm text-muted">{k}</p>
      <p className={`mt-2 text-2xl ${mono ? "tracking-wider" : "font-light"}`} dir={mono ? "ltr" : undefined}>
        {v}
      </p>
    </div>
  );
}
