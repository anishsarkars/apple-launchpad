import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCategories } from "@/lib/db";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Browse Mac and iOS apps by category.",
};

async function CategoriesGrid() {
  await io();
  const categories = await getCategories();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/directory?category=${cat.slug}`}
          className="rounded-2xl bg-faint p-6 hover:bg-subtle"
        >
          <h2 className="text-[17px] font-semibold">{cat.name}</h2>
          <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
            {cat.description}
          </p>
          <p className="mt-3 text-xs text-ink-faint">
            {cat.appCount ?? 0} {cat.appCount === 1 ? "app" : "apps"}
          </p>
        </Link>
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-14 sm:px-6">
      <PageHeader title="Categories" />
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-faint" />
            ))}
          </div>
        }
      >
        <CategoriesGrid />
      </Suspense>
    </div>
  );
}
