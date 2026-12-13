import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import "../globals.css";
import { fontVars } from "../fonts";

export const metadata: Metadata = {
  title: { default: "Lumira Admin", template: "%s · Lumira Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={fontVars} suppressHydrationWarning>
      <body className="min-h-dvh bg-bg text-ink">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
