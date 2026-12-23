import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { ArrowRight } from "lucide-react";
import { getCategories } from "@/lib/db";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Explore Apple ecosystem software organized by category across Mac, iPhone, and iPad.",
};

async function CategoriesGrid() {
  await io();
  const categories = getCategories();

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/directory?category=${cat.slug}`}
          className="group flex flex-col justify-between rounded-2xl border border-[#DDDDDD] bg-white p-6 transition-all hover:shadow-[0_6px_16px_rgba(0,0,0,0.08)]"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold text-[#18181B] group-hover:text-[#18181B] transition-colors">
                {cat.name}
              </h2>
              <span className="rounded-full bg-[#F7F7F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#18181B] tabular-nums">
                {cat.appCount ?? 0}
              </span>
            </div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#6B7280]">
              {cat.description}
            </p>
          </div>
          <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-[#18181B] group-hover:text-[#18181B]">
            <span>Browse apps</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-[#18181B]">
          Categories
        </h1>
        <p className="mt-1.5 text-sm text-[#6B7280]">
          Discover software across productivity, developer tools, design, photography, and more.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-[#F7F7F7]" />
            ))}
          </div>
        }
      >
        <CategoriesGrid />
      </Suspense>
    </div>
  );
}
