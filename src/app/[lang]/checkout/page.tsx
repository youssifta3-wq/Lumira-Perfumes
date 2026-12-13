import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { isLocale } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { getCustomer } from "@/lib/customer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "إتمام الطلب" : "Checkout", robots: { index: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[lang]/checkout">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [settings, me] = await Promise.all([getSettings(), getCustomer()]);
  return (
    <CheckoutForm
      shipping={settings.shipping}
      customer={me ? { name: me.name, phone: me.phone, email: me.email, governorate: me.governorate, city: me.city, address: me.address } : null}
    />
  );
}
