import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Analytics } from "@vercel/analytics/next"
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500"],
});

export const metadata: Metadata = {
  title: "YourStation — Agregator Film, Series & Anime",
  description:
    "Direktori terbuka untuk menemukan film, series, dan anime beserta platform resmi tempat menontonnya. Tanpa login.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${inter.variable} ${jetbrains.variable}`}
    >
      <body
        className="bg-surface text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary"
        suppressHydrationWarning
      >
        <Analytics />
        <div className="flex min-h-screen flex-col bg-surface">
          <Suspense fallback={<div className="h-16 border-b border-border-subtle bg-surface" />}>
            <SiteHeader />
          </Suspense>
          {children}
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
