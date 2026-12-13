import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getCustomer } from "@/lib/customer";
import { getDict, isLocale } from "@/lib/i18n";
import { formatDate, formatPrice } from "@/lib/format";
import { AuthForms, CustomerPasswordForm, ProfileForm } from "@/components/store/AccountForms";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/account">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "حسابي" : "Account", robots: { index: false } };
}

export default async function AccountPage({ params, searchParams }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "";
  const me = await getCustomer();

  if (!me) {
    return (
      <div className="mx-auto grid max-w-[1280px] gap-14 px-5 pt-16 md:grid-cols-[1fr_1fr] md:px-10 md:pt-24">
        <div>
          <p className="eyebrow mb-4">{t.account.title}</p>
          <h1 className="font-display text-[clamp(3rem,6vw,5.5rem)] leading-none">{t.account.signIn}</h1>
          <p className="mt-6 max-w-md text-lg text-muted">{t.account.why}</p>
          <div className="relative mt-10 hidden aspect-[5/4] overflow-hidden rounded-t-[999px] bg-bg-2 md:block">
            <Image src="/products/clear-water.webp" alt="" fill sizes="40vw" className="object-cover" />
          </div>
        </div>
        <AuthForms next={next} />
      </div>
    );
  }

  const orders = await db.select().from(s.orders).where(eq(s.orders.customerId, me.id)).orderBy(desc(s.orders.createdAt)).limit(50);
  const items = orders.length
    ? await db.select().from(s.orderItems).where(inArray(s.orderItems.orderId, orders.map((o) => o.id)))
    : [];

  return (
    <div className="mx-auto max-w-[1280px] px-5 pt-16 md:px-10 md:pt-20">
      <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow mb-4">{t.account.title}</p>
          <h1 className="font-display text-[clamp(2.8rem,6vw,5rem)] leading-none">{t.account.welcome(me.name.split(" ")[0])}</h1>
        </div>
        <form action={signOut}>
          <input type="hidden" name="lang" value={lang} />
          <button className="btn btn-ghost">{t.account.signOut}</button>
        </form>
      </div>

      <div className="grid gap-14 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="font-display mb-6 border-b border-line pb-4 text-3xl">{t.account.orders}</h2>
          {orders.length === 0 ? (
            <div className="flex flex-col items-start gap-6 py-6">
              <p className="text-lg text-muted">{t.account.noOrders}</p>
              <Link href={`/${lang}/shop`} className="btn btn-primary">
                {t.cart.emptyCta}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {orders.map((o) => {
                const its = items.filter((i) => i.orderId === o.id);
                return (
                  <li key={o.id}>
                    <Link href={`/${lang}/order/${o.code}`} className="group flex items-center gap-5 py-5">
                      <div className="flex -space-x-4 rtl:space-x-reverse">
                        {its.slice(0, 3).map((i) => (
                          <div key={i.id} className="relative size-14 overflow-hidden rounded-full border-2 border-bg bg-bg-2">
                            {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                          </div>
                        ))}
                      </div>
                      <div className="flex-1">
                        <p className="tracking-wide" dir="ltr">{o.code}</p>
                        <p className="text-sm text-muted">
                          {formatDate(o.createdAt, lang, false)} · {t.account.items(its.reduce((a, i) => a + i.quantity, 0))}
                        </p>
                      </div>
                      <div className="text-end">
                        <p className="tabular-nums">{formatPrice(o.total, lang)}</p>
                        <p className="text-sm text-accent">{t.order.statuses[o.status]}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section>
          <h2 className="font-display mb-6 border-b border-line pb-4 text-3xl">{t.account.details}</h2>
          <p className="mb-6 text-muted" dir="ltr">
            {me.phone}
          </p>
          <ProfileForm me={me} />
          <CustomerPasswordForm />
        </section>
      </div>
    </div>
  );
}
