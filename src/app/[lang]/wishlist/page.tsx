import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { WishlistView } from "@/components/store/WishlistView";

export async function generateMetadata({ params }: PageProps<"/[lang]/wishlist">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "المفضلة" : "Wishlist", robots: { index: false } };
}

export default async function WishlistPage({ params }: PageProps<"/[lang]/wishlist">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <WishlistView />;
}
