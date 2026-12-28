import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { HeaderServer, HeaderSkeleton } from "@/components/layout/header-server";
import { Footer } from "@/components/layout/footer";
import { ToastProvider } from "@/components/ui/toast-provider";
import { THEME_SCRIPT } from "@/lib/theme";
import { getSiteUrl } from "@/lib/utils";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Launchpad: great apps for Mac and iOS",
    template: "%s · Launchpad",
  },
  description:
    "Discover well-made Mac and iOS apps, straight from the people who build them.",
  openGraph: {
    type: "website",
    title: "Launchpad: great apps for Mac and iOS",
    description:
      "Discover well-made Mac and iOS apps, straight from the people who build them.",
    siteName: "Launchpad",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} h-full`}
    >
      <head>
        {/* Sets the theme before first paint so dark mode never flashes light. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-full bg-shell text-ink"
      >
        <ToastProvider>
          <div className="flex min-h-screen flex-col">
            <Suspense fallback={<HeaderSkeleton />}>
              <HeaderServer />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
