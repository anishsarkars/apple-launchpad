import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { SidebarServer, SidebarSkeleton } from "@/components/layout/sidebar-server";
import {
  RightSidebarServer,
  RightSidebarSkeleton,
} from "@/components/layout/right-sidebar-server";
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
    default: "Launchpad — Try the best Apple apps on the Internet",
    template: "%s · Launchpad",
  },
  description:
    "Genuinely useful, thoughtfully crafted apps for macOS, iPhone, and iPad, shared by indie developers and makers.",
  openGraph: {
    type: "website",
    title: "Launchpad — Try the best Apple apps on the Internet",
    description:
      "Genuinely useful, thoughtfully crafted apps for macOS, iPhone, and iPad, shared by indie developers and makers.",
    siteName: "Launchpad",
  },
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
          <div className="min-h-screen flex flex-col md:flex-row md:p-2.5 md:gap-2.5">
            <Suspense fallback={<SidebarSkeleton />}>
              <SidebarServer />
            </Suspense>
            <main className="flex-1 min-w-0 flex flex-col bg-surface md:rounded-2xl md:border md:border-line">
              <div className="flex-1 flex min-w-0">
                <div className="flex-1 min-w-0">{children}</div>
                <Suspense fallback={<RightSidebarSkeleton />}>
                  <RightSidebarServer />
                </Suspense>
              </div>
              <Footer />
            </main>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
