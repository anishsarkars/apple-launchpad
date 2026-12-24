"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import type { AppSummary, Category } from "@/lib/types";
import { AppCard } from "@/components/ui/app-card";
import { cn, PRICING_LABELS } from "@/lib/utils";

const PLATFORMS = [
  { value: "", label: "All" },
  { value: "macos", label: "Mac" },
  { value: "ios", label: "iOS" },
];

const SORT_OPTIONS = [
  { value: "", label: "Popular this week" },
  { value: "popular", label: "Most popular" },
  { value: "recent", label: "Newest" },
  { value: "alphabetical", label: "A to Z" },
];

const SELECT =
  "h-9 rounded-full bg-faint px-3.5 text-sm text-ink hover:bg-subtle focus:outline-2 focus:outline-accent";

export function DirectoryBrowser({
  items,
  total,
  page,
  totalPages,
  categories,
  isAuthenticated,
}: {
  items: AppSummary[];
  total: number;
  page: number;
  totalPages: number;
  categories: Category[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const get = (key: string) => searchParams.get(key) || "";
  const urlQuery = get("q");
  const platform = get("platform");

  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (inputRef.current) inputRef.current.value = urlQuery;
  }, [urlQuery]);

  /** Changing a filter goes back to page 1 unless `page` is in the patch. */
  function hrefWith(patch: Record<string, string>) {
    const params = new URLSearchParams(searchParams);
    params.delete("page");
    for (const [key, value] of Object.entries(patch)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const qs = params.toString();
    return qs ? `/directory?${qs}` : "/directory";
  }

  function update(patch: Record<string, string>) {
    startTransition(() => router.push(hrefWith(patch), { scroll: false }));
  }

  const hasFilters = ["q", "platform", "category", "pricing", "tag"].some(get);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex rounded-full bg-faint p-1" role="group" aria-label="Platform">
          {PLATFORMS.map((option) => (
            <button
              key={option.label}
              type="button"
              suppressHydrationWarning
              aria-pressed={platform === option.value}
              onClick={() => update({ platform: option.value })}
              className={cn(
                "rounded-full px-4 py-1 text-sm",
                platform === option.value
                  ? "bg-surface font-medium text-ink shadow-sm dark:bg-line-bold"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: inputRef.current?.value.trim() ?? "" });
          }}
          className="relative order-first w-full md:order-none md:w-auto md:flex-1"
        >
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            strokeWidth={1.8}
          />
          <input
            ref={inputRef}
            suppressHydrationWarning
            type="search"
            defaultValue={urlQuery}
            placeholder="Search"
            aria-label="Search apps"
            className="h-9 w-full rounded-full bg-faint pl-10 pr-4 text-sm placeholder:text-ink-faint focus:outline-2 focus:outline-accent"
          />
        </form>

        <select
          suppressHydrationWarning
          aria-label="Category"
          value={get("category")}
          onChange={(e) => update({ category: e.target.value })}
          className={SELECT}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          suppressHydrationWarning
          aria-label="Price"
          value={get("pricing")}
          onChange={(e) => update({ pricing: e.target.value })}
          className={SELECT}
        >
          <option value="">Any price</option>
          {Object.entries(PRICING_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          suppressHydrationWarning
          aria-label="Sort"
          value={get("sort") === "trending" ? "" : get("sort")}
          onChange={(e) => update({ sort: e.target.value })}
          className={SELECT}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-8 flex items-center gap-4 border-b border-line pb-3 text-sm text-ink-muted">
        <span className="tabular-nums" aria-live="polite">
          {total} {total === 1 ? "app" : "apps"}
          {get("tag") && ` tagged “${get("tag")}”`}
        </span>
        {hasFilters && (
          <Link href="/directory" className="text-accent-text hover:underline">
            Clear filters
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-xl font-semibold">No apps found</p>
          <p className="mt-1 text-ink-muted">Try a different search or filter.</p>
        </div>
      ) : (
        <div
          className={cn(
            "grid grid-cols-1 gap-x-12 transition-opacity md:grid-cols-2",
            isPending && "opacity-50"
          )}
        >
          {items.map((app) => (
            <AppCard key={app.id} app={app} isAuthenticated={isAuthenticated} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Pages"
          className="mt-8 flex items-center justify-center gap-6 text-sm"
        >
          {page > 1 && (
            <Link href={hrefWith({ page: String(page - 1) })} className="text-accent-text hover:underline">
              Previous
            </Link>
          )}
          <span className="tabular-nums text-ink-muted">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link href={hrefWith({ page: String(page + 1) })} className="text-accent-text hover:underline">
              Next
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
