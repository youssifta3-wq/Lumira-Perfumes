import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";
import { Wordmark } from "@/components/brand/Wordmark";
import { getAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <div
        className="relative hidden overflow-hidden bg-teal md:block"
        style={{ backgroundImage: "url(/products/amber-studio.webp)", backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-teal/90 via-teal/20 to-transparent" />
        <Wordmark className="absolute bottom-10 left-10 h-14 w-auto text-cream" />
      </div>
      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <Wordmark className="mb-10 h-10 w-auto md:hidden" />
          <p className="eyebrow mb-3">Admin</p>
          <h1 className="font-display mb-10 text-5xl">Welcome back</h1>
          <LoginForm />
          <Link href="/en" className="mt-10 inline-block text-sm text-muted hover:text-accent">
            ← Back to store
          </Link>
        </div>
      </div>
    </div>
  );
}
