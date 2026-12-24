"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUp, Bookmark } from "lucide-react";
import type { AppSummary } from "@/lib/types";
import { cn, PLATFORM_LABELS, PRICING_LABELS } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

export function AppCard({
  app,
  isAuthenticated = false,
  rank,
}: {
  app: AppSummary;
  isAuthenticated?: boolean;
  rank?: number;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [upvoted, setUpvoted] = useState(Boolean(app.hasUpvoted));
  const [upvoteCount, setUpvoteCount] = useState(app.upvoteCount);
  const [bookmarked, setBookmarked] = useState(Boolean(app.hasBookmarked));
  const [busyVote, setBusyVote] = useState(false);
  const [busyBookmark, setBusyBookmark] = useState(false);

  async function handleUpvote(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast("Sign in to upvote applications.", "info");
      router.push(`/auth/login?next=/apps/${app.slug}`);
      return;
    }
    if (busyVote) return;
    setBusyVote(true);

    const prevUpvoted = upvoted;
    const prevCount = upvoteCount;
    setUpvoted(!prevUpvoted);
    setUpvoteCount(prevUpvoted ? Math.max(0, prevCount - 1) : prevCount + 1);

    try {
      const res = await fetch(`/api/apps/${app.id}/vote`, { method: "POST" });
      if (!res.ok) {
        setUpvoted(prevUpvoted);
        setUpvoteCount(prevCount);
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Could not update vote.", "error");
      } else {
        const data = await res.json();
        setUpvoted(Boolean(data.upvoted));
        setUpvoteCount(Number(data.upvoteCount));
      }
    } catch {
      setUpvoted(prevUpvoted);
      setUpvoteCount(prevCount);
      showToast("Network error while voting.", "error");
    } finally {
      setBusyVote(false);
    }
  }

  async function handleBookmark(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast("Sign in to save applications.", "info");
      router.push(`/auth/login?next=/apps/${app.slug}`);
      return;
    }
    if (busyBookmark) return;
    setBusyBookmark(true);
    const prev = bookmarked;
    setBookmarked(!prev);

    try {
      const res = await fetch(`/api/apps/${app.id}/bookmark`, { method: "POST" });
      if (!res.ok) {
        setBookmarked(prev);
        showToast("Could not update bookmark.", "error");
      } else {
        const data = await res.json();
        setBookmarked(Boolean(data.bookmarked));
        showToast(
          data.bookmarked ? `Saved ${app.name}` : `Removed ${app.name}`,
          "success"
        );
      }
    } catch {
      setBookmarked(prev);
      showToast("Network error while saving.", "error");
    } finally {
      setBusyBookmark(false);
    }
  }

  const platformsText = app.platforms
    .filter((p) => p !== "universal")
    .slice(0, 3)
    .map((p) => PLATFORM_LABELS[p])
    .join(" · ");

  return (
    <article className="group relative flex flex-col">
      {/* Clean Showcase Screenshot Frame */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-line bg-shell">
        <img
          src={app.previewUrl || app.iconUrl}
          alt={`${app.name} preview`}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
        />
      </div>

      {/* Clean Icon + Title + Subtitle Row (matching reference) */}
      <div className="mt-3.5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <img
            src={app.iconUrl}
            alt={`${app.name} icon`}
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-[11px] border border-line bg-surface object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {typeof rank === "number" && (
                <span className="text-xs font-medium text-ink-faint tabular-nums">
                  #{rank}
                </span>
              )}
              <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-ink truncate">
                <Link
                  href={`/apps/${app.slug}`}
                  className="after:absolute after:inset-0 after:content-['']"
                >
                  {app.name}
                </Link>
              </h3>
              {app.isPromoted && (
                <span className="rounded border border-line bg-faint px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                  Promoted
                </span>
              )}
              {app.isDemo && (
                <span className="rounded border border-line bg-faint px-1.5 py-0.5 text-[10px] font-medium text-ink-faint">
                  Demo
                </span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-1 text-[13px] text-ink-muted">
              {app.tagline}
            </p>
            <p className="mt-0.5 text-[11.5px] text-ink-faint truncate">
              {platformsText || "Universal"} · {app.category.name} ·{" "}
              {PRICING_LABELS[app.pricingModel]}
            </p>
          </div>
        </div>

        {/* Minimal Upvote + Bookmark Controls */}
        <div className="relative z-10 flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            suppressHydrationWarning
            onClick={handleBookmark}
            disabled={busyBookmark}
            aria-label={bookmarked ? `Remove ${app.name} bookmark` : `Bookmark ${app.name}`}
            title={bookmarked ? "Saved" : "Save app"}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg border transition-colors",
              bookmarked
                ? "border-ink bg-ink text-on-ink"
                : "border-line-strong bg-surface text-ink-muted hover:border-line-hover hover:text-ink"
            )}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              strokeWidth={1.9}
              fill={bookmarked ? "currentColor" : "none"}
            />
          </button>

          <button
            type="button"
            suppressHydrationWarning
            onClick={handleUpvote}
            disabled={busyVote}
            aria-label={upvoted ? `Remove upvote for ${app.name}` : `Upvote ${app.name}`}
            aria-pressed={upvoted}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors tabular-nums",
              upvoted
                ? "border-ink bg-ink text-on-ink"
                : "border-line-strong bg-surface text-ink hover:border-line-hover hover:bg-faint"
            )}
          >
            <ArrowUp className="h-3 w-3" strokeWidth={2.2} />
            <span>{upvoteCount}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
