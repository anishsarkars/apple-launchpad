import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getCategories, getTags, queryDirectory } from "@/lib/db";
import { DirectoryBrowser } from "@/components/directory/directory-browser";
import type { ApplePlatform, AppSortOption, PricingModel } from "@/lib/types";

export const metadata: Metadata = {
  title: "App Directory",
  description:
    "Browse and filter curated Mac, iPhone, and iPad applications by platform, category, pricing, and popularity.",
};

async function DirectoryLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await io();
  const params = await searchParams;
  const user = await getCurrentUser();
  const str = (key: string) => {
    const val = params[key];
    return Array.isArray(val) ? val[0] : val;
  };

  const result = await queryDirectory({
    q: str("q"),
    platformFilter: str("platform") || "all",
    platform: (str("platform") as ApplePlatform | "all") || "all",
    category: str("category") || "all",
    pricing: (str("pricing") as PricingModel | "all") || "all",
    tag: str("tag") || "all",
    sort: (str("sort") as AppSortOption) || "trending",
    page: Number(str("page") || "1"),
    pageSize: 18,
    viewerId: user?.id,
  });

  const categories = await getCategories();
  const tags = await getTags();

  return (
    <DirectoryBrowser
      initialItems={result.items}
      initialTotal={result.total}
      initialPage={result.page}
      initialTotalPages={result.totalPages}
      categories={categories}
      tags={tags}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-7">
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-ink-soft">
          App Directory
        </h1>
        <p className="mt-1.5 text-sm text-ink-cool">
          Explore all published applications across macOS, iPhone, and iPad.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-24 rounded-2xl border border-line-soft bg-shell" />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="aspect-[16/10] rounded-2xl bg-shell"
                />
              ))}
            </div>
          </div>
        }
      >
        <DirectoryLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
