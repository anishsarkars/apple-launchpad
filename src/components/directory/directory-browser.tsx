"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import type { AppSummary, Category, Tag } from "@/lib/types";
import { AppCard } from "@/components/ui/app-card";
import { PRICING_LABELS } from "@/lib/utils";

const PLATFORM_OPTIONS = [
  { value: "all", label: "All platforms" },
  { value: "macos", label: "macOS" },
  { value: "iphone", label: "iPhone" },
  { value: "ipad", label: "iPad" },
  { value: "mobile", label: "iPhone & iPad" },
  { value: "universal", label: "Universal" },
];

const SORT_OPTIONS = [
  { value: "trending", label: "Trending" },
  { value: "popular", label: "Most Popular" },
  { value: "recent", label: "Recently Added" },
  { value: "most_voted", label: "Most Voted" },
  { value: "alphabetical", label: "Alphabetical" },
];

const PRICING_OPTIONS = [
  { value: "all", label: "All pricing" },
  ...Object.entries(PRICING_LABELS).map(([value, label]) => ({ value, label })),
];

export function DirectoryBrowser({
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  categories,
  tags,
  isAuthenticated,
}: {
  initialItems: AppSummary[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  categories: Category[];
  tags: Tag[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const platform = searchParams.get("platform") || "all";
  const category = searchParams.get("category") || "all";
  const pricing = searchParams.get("pricing") || "all";
  const tag = searchParams.get("tag") || "all";
  const sort = searchParams.get("sort") || "trending";
  const page = Number(searchParams.get("page") || String(initialPage));
  const urlQuery = searchParams.get("q") || "";

  const [q, setQ] = useState(urlQuery);
  const [items, setItems] = useState<AppSummary[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(false);

  const initialQsRef = useRef(searchParams.toString());

  useEffect(() => {
    const qs = searchParams.toString();
    if (qs === initialQsRef.current) return;
    initialQsRef.current = qs;

    let cancelled = false;
    fetch(`/api/apps?${qs}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setItems(data.items);
          setTotal(data.total);
          setTotalPages(data.totalPages);
          setQ(searchParams.get("q") || "");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const applyParams = useCallback(
    (next: {
      q: string;
      platform: string;
      category: string;
      pricing: string;
      tag: string;
      sort: string;
      page: number;
    }) => {
      const params = new URLSearchParams();
      if (next.q.trim()) params.set("q", next.q.trim());
      if (next.platform !== "all") params.set("platform", next.platform);
      if (next.category !== "all") params.set("category", next.category);
      if (next.pricing !== "all") params.set("pricing", next.pricing);
      if (next.tag !== "all") params.set("tag", next.tag);
      if (next.sort !== "trending") params.set("sort", next.sort);
      if (next.page > 1) params.set("page", String(next.page));

      const qs = params.toString();
      setLoading(true);
      startTransition(() => {
        router.replace(qs ? `/directory?${qs}` : "/directory", { scroll: false });
      });
    },
    [router]
  );

  function updateFilter(
    patch: Partial<{
      q: string;
      platform: string;
      category: string;
      pricing: string;
      tag: string;
      sort: string;
      page: number;
    }>
  ) {
    applyParams({
      q,
      platform,
      category,
      pricing,
      tag,
      sort,
      page: 1,
      ...patch,
    });
  }

  function resetFilters() {
    setQ("");
    applyParams({
      q: "",
      platform: "all",
      category: "all",
      pricing: "all",
      tag: "all",
      sort: "trending",
      page: 1,
    });
  }

  const hasActiveFilters =
    urlQuery.trim() !== "" ||
    platform !== "all" ||
    category !== "all" ||
    pricing !== "all" ||
    tag !== "all";

  return (
    <div className="space-y-8">
      {/* Airbnb-style Rounded Filter Controls Bar */}
      <div className="rounded-2xl border border-[#DDDDDD] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.04)] space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ q });
            }}
            className="relative flex-1"
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              suppressHydrationWarning
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by app name, developer, or keyword..."
              className="h-10 w-full rounded-full border border-[#DDDDDD] bg-[#F7F7F7] pl-10 pr-4 text-sm text-[#18181B] placeholder:text-[#6B7280] focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              suppressHydrationWarning
              aria-label="Filter by platform"
              value={platform}
              onChange={(e) => updateFilter({ platform: e.target.value })}
              className="h-10 rounded-full border border-[#DDDDDD] bg-white px-4 text-[13px] font-medium text-[#18181B] hover:border-[#18181B] focus:outline-none"
            >
              {PLATFORM_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              suppressHydrationWarning
              aria-label="Filter by category"
              value={category}
              onChange={(e) => updateFilter({ category: e.target.value })}
              className="h-10 rounded-full border border-[#DDDDDD] bg-white px-4 text-[13px] font-medium text-[#18181B] hover:border-[#18181B] focus:outline-none"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              suppressHydrationWarning
              aria-label="Filter by pricing"
              value={pricing}
              onChange={(e) => updateFilter({ pricing: e.target.value })}
              className="h-10 rounded-full border border-[#DDDDDD] bg-white px-4 text-[13px] font-medium text-[#18181B] hover:border-[#18181B] focus:outline-none"
            >
              {PRICING_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              suppressHydrationWarning
              aria-label="Sort apps"
              value={sort}
              onChange={(e) => updateFilter({ sort: e.target.value })}
              className="h-10 rounded-full border border-[#DDDDDD] bg-white px-4 text-[13px] font-medium text-[#18181B] hover:border-[#18181B] focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#ECEEF2]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Tags:
            </span>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => updateFilter({ tag: "all" })}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                tag === "all"
                  ? "bg-[#18181B] text-white"
                  : "bg-[#F7F7F7] text-[#6B7280] hover:text-[#18181B]"
              }`}
            >
              All
            </button>
            {tags.slice(0, 10).map((t) => (
              <button
                suppressHydrationWarning
                key={t.id}
                type="button"
                onClick={() =>
                  updateFilter({ tag: tag === t.slug ? "all" : t.slug })
                }
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  tag === t.slug
                    ? "bg-[#18181B] text-white"
                    : "bg-[#F7F7F7] text-[#6B7280] hover:text-[#18181B]"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#6B7280]">
            <span className="font-medium tabular-nums">
              {total} {total === 1 ? "app" : "apps"}
            </span>
            {hasActiveFilters && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-semibold text-[#18181B] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading || isPending ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="space-y-3 animate-pulse">
              <div className="aspect-[16/10] rounded-2xl bg-[#F7F7F7]" />
              <div className="h-4 w-2/3 rounded bg-[#F7F7F7]" />
              <div className="h-3 w-full rounded bg-[#F7F7F7]" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDDDDD] bg-[#F7F7F7] px-6 py-16 text-center">
          <p className="text-[16px] font-semibold text-[#18181B]">
            No exact matches
          </p>
          <p className="mt-1 text-sm text-[#6B7280]">
            Try changing or removing some of your filters to see more Apple apps.
          </p>
          {hasActiveFilters && (
            <button
              suppressHydrationWarning
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#18181B] bg-white px-5 py-2.5 text-xs font-semibold text-[#18181B] hover:bg-[#F7F7F7]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
          {items.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              isAuthenticated={isAuthenticated}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[#ECEEF2] pt-6 text-xs text-[#6B7280]">
          <span className="font-medium tabular-nums">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              suppressHydrationWarning
              type="button"
              disabled={page <= 1}
              onClick={() => updateFilter({ page: page - 1 })}
              className="rounded-full border border-[#DDDDDD] bg-white px-4 py-2 font-semibold text-[#18181B] disabled:opacity-40 hover:border-[#18181B]"
            >
              Previous
            </button>
            <button
              suppressHydrationWarning
              type="button"
              disabled={page >= totalPages}
              onClick={() => updateFilter({ page: page + 1 })}
              className="rounded-full border border-[#DDDDDD] bg-white px-4 py-2 font-semibold text-[#18181B] disabled:opacity-40 hover:border-[#18181B]"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
