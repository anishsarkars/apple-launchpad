import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getCategories, getTags, queryDirectory } from "@/lib/db";
import { HeroSearch } from "@/components/search/hero-search";
import { DirectoryBrowser } from "@/components/directory/directory-browser";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search applications, developers, categories, and tags across Launchpad.",
};

async function SearchResultsLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await io();
  const params = await searchParams;
  const qVal = Array.isArray(params.q) ? params.q[0] : params.q;
  const user = await getCurrentUser();
  const result = await queryDirectory({
    q: qVal || "",
    viewerId: user?.id,
    page: 1,
    pageSize: 18,
  });

  return (
    <div className="space-y-8">
      <HeroSearch initialQuery={qVal || ""} />
      <DirectoryBrowser
        initialItems={result.items}
        initialTotal={result.total}
        initialPage={result.page}
        initialTotalPages={result.totalPages}
        categories={await getCategories()}
        tags={await getTags()}
        isAuthenticated={Boolean(user)}
      />
    </div>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-ink-soft">
          Search Launchpad
        </h1>
        <p className="mt-1.5 text-sm text-ink-cool">
          Search across app names, descriptions, developers, categories, and tags.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-48 rounded-2xl border border-line-soft bg-shell" />
        }
      >
        <SearchResultsLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
