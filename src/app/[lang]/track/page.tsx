import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { ContentPage } from "@/components/store/ContentPage";
import { getDict, isLocale } from "@/lib/i18n";
import { normalizeEgyptPhone } from "@/lib/format";
import { signOrderToken } from "@/lib/order-token";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/track">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "تتبع الطلب" : "Track order" };
}

export default async function TrackPage({ params, searchParams }: PageProps<"/[lang]/track">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const sp = await searchParams;
  const code = typeof sp.code === "string" ? sp.code.trim().toUpperCase() : "";
  const hasPhoneParam = typeof sp.phone === "string" && sp.phone.trim() !== "";
  const phone = hasPhoneParam ? normalizeEgyptPhone(sp.phone as string) : null;
  let miss = false;
  if (hasPhoneParam) {
    const order =
      phone && /^LM-[A-Z0-9]{6}$/.test(code)
        ? await db.select({ code: s.orders.code, phone: s.orders.phone }).from(s.orders).where(and(eq(s.orders.code, code), eq(s.orders.phone, phone))).get()
        : null;
    if (order) redirect(`/${lang}/order/${order.code}?k=${signOrderToken(order.code, order.phone)}`);
    miss = true;
  }
  return (
    <ContentPage title={t.track.title} intro={t.track.body}>
      <form className="flex max-w-xl flex-col gap-8">
        <label className="block">
          <span className="text-sm text-muted">{t.track.code}</span>
          <input name="code" defaultValue={code} required dir="ltr" className="field tracking-wider uppercase rtl:text-right" placeholder="LM-" />
        </label>
        <label className="block">
          <span className="text-sm text-muted">{t.checkout.phone}</span>
          <input name="phone" type="tel" inputMode="tel" required dir="ltr" className="field rtl:text-right" />
        </label>
        {miss && (
          <p className="text-sm text-[#c2553f]" role="alert">
            {t.track.notFound}
          </p>
        )}
        <button className="btn btn-primary self-start">{t.track.submit}</button>
      </form>
    </ContentPage>
  );
}
