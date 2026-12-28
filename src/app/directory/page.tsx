import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getCategories, queryDirectory } from "@/lib/db";
import { DirectoryBrowser } from "@/components/directory/directory-browser";
import { TilesSkeleton } from "@/components/ui/tile";
import { PageHeader } from "@/components/ui/page-header";
import type { AppSortOption, PricingModel } from "@/lib/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Apps",
  description: "Browse Mac and iOS apps by category, price and popularity.",
};

async function DirectoryLoader({ searchParams }: { searchParams: SearchParams }) {
  await io();
  const params = await searchParams;
  const get = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const platform = get("platform");
  const user = await getCurrentUser();
  const [result, categories] = await Promise.all([
    queryDirectory({
      q: get("q"),
      platformFilter: platform,
      category: get("category"),
      pricing: get("pricing") as PricingModel | undefined,
      tag: get("tag"),
      sort: get("sort") as AppSortOption | undefined,
      page: Number(get("page") || "1"),
      pageSize: 24,
      viewerId: user?.id,
    }),
    getCategories(),
  ]);
  const category = categories.find((c) => c.slug === get("category"));

  return (
    <>
      <PageHeader
        title={
          category?.name ??
          (platform === "macos"
            ? "Mac apps"
            : platform === "ios"
              ? "iOS apps"
              : "All apps")
        }
        count={result.total}
      />
      <DirectoryBrowser
        items={result.items}
        total={result.total}
        page={result.page}
        totalPages={result.totalPages}
        categories={categories}
        isAuthenticated={Boolean(user)}
      />
    </>
  );
}

export default function DirectoryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <Suspense fallback={<TilesSkeleton />}>
        <DirectoryLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
