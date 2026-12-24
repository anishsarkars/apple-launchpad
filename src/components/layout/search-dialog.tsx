"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

interface SearchResult {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon_url: string;
}

export function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const q = query.trim();

  useEffect(() => {
    if (!q) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?mode=autocomplete&q=${encodeURIComponent(q)}`
        );
        const data = res.ok ? await res.json() : { apps: [] };
        if (!cancelled) setResults(data.apps);
      } catch {
        if (!cancelled) setResults([]);
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search apps"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onClose();
            router.push(q ? `/directory?q=${encodeURIComponent(q)}` : "/directory");
          }}
          className="flex items-center gap-3 px-5"
        >
          <Search className="h-5 w-5 text-ink-faint" strokeWidth={1.8} />
          <input
            type="search"
            suppressHydrationWarning
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value.trim()) setResults(null);
            }}
            placeholder="Search apps"
            aria-label="Search apps"
            className="h-14 flex-1 bg-transparent text-[17px] placeholder:text-ink-faint focus:outline-none"
          />
        </form>

        {q && results && (
          <div className="max-h-96 overflow-y-auto border-t border-line p-2">
            {results.map((app) => (
              <Link
                key={app.id}
                href={`/apps/${app.slug}`}
                onClick={onClose}
                className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-hover"
              >
                <img src={app.icon_url} alt="" className="h-10 w-10 rounded-[10px]" />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-medium">
                    {app.name}
                  </span>
                  <span className="block truncate text-[13px] text-ink-muted">
                    {app.tagline}
                  </span>
                </span>
              </Link>
            ))}
            {results.length === 0 && (
              <p className="py-8 text-center text-sm text-ink-muted">
                No results for “{q}”
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
