import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCategories } from "@/lib/db";
import { GroupTile, TilesSkeleton } from "@/components/ui/tile";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Browse Mac and iOS apps by category.",
};

async function CategoriesGrid() {
  await io();
  const categories = (await getCategories()).filter((c) => c.appCount);

  return (
    <>
      <PageHeader title="Categories" count={categories.length || undefined} />
      {categories.length === 0 && (
        <p className="rounded-md bg-surface py-24 text-center text-ink-muted">
          Categories appear here as apps launch.
        </p>
      )}
      <div className="tiles">
        {categories.map((cat) => (
          <GroupTile
            key={cat.id}
            href={`/directory?category=${cat.slug}`}
            label={`${cat.appCount ?? 0} ${cat.appCount === 1 ? "app" : "apps"}`}
            title={cat.name}
            covers={cat.covers ?? []}
          />
        ))}
      </div>
    </>
  );
}

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <Suspense
        fallback={
          <>
            <PageHeader title="Categories" />
            <TilesSkeleton />
          </>
        }
      >
        <CategoriesGrid />
      </Suspense>
    </div>
  );
}
