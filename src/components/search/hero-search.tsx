"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Search, Tag, User } from "lucide-react";

interface AutocompleteResponse {
  apps: Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    icon_url: string;
    category_name: string;
  }>;
  categories: Array<{ id: string; slug: string; name: string }>;
  developers: Array<{ id: string; slug: string; name: string }>;
  tags: Array<{ id: string; slug: string; name: string }>;
}

const RECENT_KEY = "launchpad_recent_searches";

export function HeroSearch({
  initialQuery = "",
  placeholder = "Search apps, categories, or developers...",
}: {
  initialQuery?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AutocompleteResponse | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?mode=autocomplete&q=${encodeURIComponent(trimmed)}`
        );
        if (res.ok) {
          setResults(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  function loadRecentFromStorage() {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (Array.isArray(saved)) setRecent(saved.slice(0, 5));
    } catch {
      // ignore localStorage errors
    }
  }

  function saveRecent(term: string) {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r !== clean)].slice(0, 5);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) saveRecent(trimmed);
    setOpen(false);
    router.push(
      trimmed ? `/directory?q=${encodeURIComponent(trimmed)}` : "/directory"
    );
  }

  const hasResults =
    results &&
    (results.apps.length > 0 ||
      results.categories.length > 0 ||
      results.developers.length > 0 ||
      results.tags.length > 0);

  return (
    <div ref={containerRef} className="relative w-full max-w-2xl">
      <form
        onSubmit={handleSubmit}
        className="relative flex items-center rounded-full border border-[#DDDDDD] bg-white p-1.5 pl-5 shadow-[0_3px_12px_rgba(0,0,0,0.08)] transition-shadow focus-within:shadow-[0_6px_20px_rgba(0,0,0,0.12)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.1)]"
      >
        <input
          type="search"
          suppressHydrationWarning
          value={query}
          onFocus={() => {
            loadRecentFromStorage();
            setOpen(true);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (!val.trim()) setResults(null);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search apps, categories, or developers"
          className="h-11 flex-1 bg-transparent pr-3 text-[14.5px] font-medium text-[#18181B] placeholder:font-normal placeholder:text-[#6B7280] focus:outline-none"
        />
        <button
          type="submit"
          suppressHydrationWarning
          aria-label="Search"
          className="flex h-11 items-center gap-2 rounded-full bg-[#18181B] text-white hover:bg-[#27272A] px-5 text-sm font-semibold shadow-xs transition-transform active:scale-[0.98]"
        >
          <Search className="h-4 w-4" strokeWidth={2.4} />
          <span className="hidden sm:inline">Search</span>
        </button>
      </form>

      {open && (query.trim().length > 0 || recent.length > 0) && (
        <div className="absolute left-0 right-0 top-16 z-40 rounded-3xl border border-[#DDDDDD] bg-white p-3 shadow-[0_12px_36px_rgba(0,0,0,0.14)]">
          {query.trim().length === 0 && recent.length > 0 && (
            <div>
              <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                Recent searches
              </p>
              {recent.map((term) => (
                <button
                  suppressHydrationWarning
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    setOpen(false);
                    router.push(`/directory?q=${encodeURIComponent(term)}`);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-[13.5px] font-medium text-[#18181B] hover:bg-[#F7F7F7]"
                >
                  <Clock className="h-4 w-4 text-[#6B7280]" />
                  <span>{term}</span>
                </button>
              ))}
            </div>
          )}

          {query.trim().length > 0 && (
            <div>
              {loading && !results && (
                <p className="px-3 py-3 text-xs text-[#6B7280]">Searching…</p>
              )}

              {results && !hasResults && (
                <div className="px-3 py-4 text-center">
                  <p className="text-xs text-[#6B7280]">
                    No matches for &ldquo;{query.trim()}&rdquo;
                  </p>
                </div>
              )}

              {results && results.apps.length > 0 && (
                <div className="mb-1">
                  <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Apps
                  </p>
                  {results.apps.map((app) => (
                    <Link
                      key={app.id}
                      href={`/apps/${app.slug}`}
                      onClick={() => {
                        saveRecent(app.name);
                        setOpen(false);
                      }}
                      className="flex items-center gap-3 rounded-2xl px-3 py-2 hover:bg-[#F7F7F7]"
                    >
                      <img
                        src={app.icon_url}
                        alt={app.name}
                        className="h-9 w-9 rounded-xl border border-[#ECEEF2]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-semibold text-[#18181B] truncate">
                          {app.name}
                        </p>
                        <p className="text-[12px] text-[#6B7280] truncate">
                          {app.tagline}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#F7F7F7] px-2.5 py-0.5 text-[11px] font-medium text-[#6B7280]">
                        {app.category_name}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {results &&
                (results.categories.length > 0 ||
                  results.developers.length > 0 ||
                  results.tags.length > 0) && (
                  <div className="border-t border-[#ECEEF2] pt-2 mt-2 flex flex-wrap gap-1.5 px-2 py-1">
                    {results.categories.map((c) => (
                      <Link
                        key={c.id}
                        href={`/directory?category=${c.slug}`}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DDDDDD] bg-white px-3 py-1 text-xs font-medium text-[#18181B] hover:border-[#18181B]"
                      >
                        <span>{c.name}</span>
                      </Link>
                    ))}
                    {results.developers.map((d) => (
                      <Link
                        key={d.id}
                        href={`/developers/${d.slug}`}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DDDDDD] bg-white px-3 py-1 text-xs font-medium text-[#18181B] hover:border-[#18181B]"
                      >
                        <User className="h-3 w-3 text-[#6B7280]" />
                        <span>{d.name}</span>
                      </Link>
                    ))}
                    {results.tags.map((t) => (
                      <Link
                        key={t.id}
                        href={`/directory?tag=${t.slug}`}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#ECEEF2] bg-[#F7F7F7] px-3 py-1 text-xs text-[#6B7280] hover:text-[#18181B]"
                      >
                        <Tag className="h-3 w-3" />
                        <span>{t.name}</span>
                      </Link>
                    ))}
                  </div>
                )}

              <Link
                href={`/directory?q=${encodeURIComponent(query.trim())}`}
                onClick={() => {
                  saveRecent(query.trim());
                  setOpen(false);
                }}
                className="mt-1 flex items-center justify-between rounded-2xl border-t border-[#ECEEF2] px-3 py-2.5 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5]"
              >
                <span>See all results for &ldquo;{query.trim()}&rdquo;</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
