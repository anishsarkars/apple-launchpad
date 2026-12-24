"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ChevronRight, FolderHeart, MessageSquare } from "lucide-react";

interface RightSidebarData {
  latestLaunches: Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    icon_url: string;
    published_at: string | null;
    created_at: string;
    category_name: string;
  }>;
  discussions: Array<{
    id: string;
    body: string;
    created_at: string;
    app_slug: string;
    app_name: string;
    app_icon_url: string;
    app_upvotes: number;
    app_comments: number;
    author_username: string;
  }>;
  collections: Array<{
    id: string;
    slug: string;
    title: string;
    app_count: number;
  }>;
}

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

function formatBadgeDate(iso: string | null, fallback: string) {
  const d = new Date(iso || fallback);
  if (Number.isNaN(d.getTime())) return { month: "NEW", day: "•" };
  return {
    month: MONTHS[d.getUTCMonth()] || "NEW",
    day: String(d.getUTCDate()),
  };
}

export function RightSidebar({ data }: { data: RightSidebarData }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <aside className="hidden xl:block w-[290px] shrink-0 border-l border-line px-6 py-10">
      <div className="sticky top-8 space-y-8">
        {/* Section 1: Recently Launched */}
        <section className="space-y-3">
          <div>
            <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-ink">
              Recently Launched
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
              Latest approved apps across macOS, iPhone, and iPad from indie makers.
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {data.latestLaunches.map((item) => {
              const badge = formatBadgeDate(item.published_at, item.created_at);
              return (
                <Link
                  key={item.id}
                  href={`/apps/${item.slug}`}
                  className="group flex items-start gap-3 rounded-xl p-1.5 -mx-1.5 transition-colors hover:bg-hover"
                >
                  <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border border-line-strong bg-surface text-center">
                    <span className="w-full bg-ink py-0.5 text-[8.5px] font-bold tracking-wider text-on-ink leading-none">
                      {badge.month}
                    </span>
                    <span className="flex-1 flex items-center text-[13px] font-semibold text-ink leading-none tabular-nums">
                      {badge.day}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <img
                          src={item.icon_url}
                          alt={item.name}
                          className="h-4 w-4 shrink-0 rounded border border-line"
                        />
                        <span className="text-[13px] font-semibold text-ink truncate group-hover:underline">
                          {item.name}
                        </span>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-ink-muted">
                      {item.tagline}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Section 2: Trending Discussions */}
        <section className="space-y-4 border-t border-line pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-ink">
              Trending Discussions
            </h2>
            <Link
              href="/directory?sort=popular"
              className="text-[11.5px] font-medium text-ink-muted hover:text-ink"
            >
              Browse
            </Link>
          </div>

          {data.discussions.length === 0 ? (
            <p className="text-xs text-ink-muted">
              No community discussions yet.
            </p>
          ) : (
            <div className="space-y-4">
              {data.discussions.map((d) => (
                <Link
                  key={d.id}
                  href={`/apps/${d.app_slug}`}
                  className="group block space-y-1.5 rounded-xl p-1.5 -mx-1.5 transition-colors hover:bg-hover"
                >
                  <div className="flex items-center gap-1.5 text-[11.5px] text-ink-muted">
                    <img
                      src={d.app_icon_url}
                      alt={d.app_name}
                      className="h-4 w-4 rounded border border-line"
                    />
                    <span className="font-medium text-ink-dim">
                      apps/{d.app_slug}
                    </span>
                    <span className="text-ink-ghost">·</span>
                    <span className="truncate">@{d.author_username}</span>
                  </div>

                  <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink group-hover:underline">
                    {d.body}
                  </p>

                  <div className="flex items-center gap-3 text-[11px] text-ink-muted tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <ArrowUp className="h-3 w-3" />
                      Upvote ({d.app_upvotes})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" />
                      {d.app_comments}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Curated Collections */}
        {data.collections.length > 0 && (
          <section className="space-y-3 border-t border-line pt-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-ink">
                Curated Lists
              </h2>
              <Link
                href="/collections"
                className="text-[11.5px] font-medium text-ink-muted hover:text-ink"
              >
                All
              </Link>
            </div>

            <div className="space-y-2">
              {data.collections.map((c) => (
                <Link
                  key={c.id}
                  href={`/collections/${c.slug}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-line bg-faint px-3 py-2 text-xs transition-colors hover:border-line-hover hover:bg-surface"
                >
                  <span className="flex items-center gap-2 font-medium text-ink truncate">
                    <FolderHeart className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    <span className="truncate">{c.title}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-ink-muted tabular-nums">
                    {c.app_count}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
