"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronUp, MessageCircle } from "lucide-react";
import type { AppSummary } from "@/lib/types";
import { cn, getPlatformNames, PRICING_LABELS } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

const MEDALS = ["bg-gold", "bg-silver", "bg-bronze"].map(
  (color) => `${color} text-on-medal`
);

export function AppCard({
  app,
  rank,
  isAuthenticated = false,
}: {
  app: AppSummary;
  /** Its place in a launch week. Adds the number and a larger vote button. */
  rank?: number;
  isAuthenticated?: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [upvoted, setUpvoted] = useState(Boolean(app.hasUpvoted));
  const [upvoteCount, setUpvoteCount] = useState(app.upvoteCount);
  const [busyVote, setBusyVote] = useState(false);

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

  return (
    <article className="relative flex items-center gap-4 border-b border-line py-4">
      {rank !== undefined && (
        <span
          className={cn(
            "-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
            MEDALS[rank - 1] ?? "text-ink-muted"
          )}
        >
          <span className="sr-only">Place </span>
          {rank}
        </span>
      )}
      <img
        src={app.iconUrl}
        alt=""
        width={64}
        height={64}
        className="h-16 w-16 shrink-0 rounded-[15px] object-cover"
      />
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[17px] font-semibold tracking-[-0.015em] text-ink">
          <Link
            href={`/apps/${app.slug}`}
            className="after:absolute after:inset-0 after:content-['']"
          >
            {app.name}
          </Link>
        </h3>
        <p className="truncate text-sm text-ink-muted">{app.tagline}</p>
        <p className="mt-0.5 truncate text-xs text-ink-faint">
          {[
            ...getPlatformNames(app.platforms),
            app.category.name,
            PRICING_LABELS[app.pricingModel],
          ].join(" · ")}
          {rank !== undefined && app.commentCount > 0 && (
            <>
              {" · "}
              <MessageCircle className="mb-0.5 inline h-3 w-3" aria-hidden />{" "}
              {app.commentCount}
              <span className="sr-only"> comments</span>
            </>
          )}
        </p>
      </div>
      <button
        type="button"
        suppressHydrationWarning
        onClick={handleUpvote}
        disabled={busyVote}
        aria-label={`${upvoted ? "Remove upvote for" : "Upvote"} ${app.name}, ${upvoteCount}`}
        aria-pressed={upvoted}
        className={cn(
          "relative z-10 inline-flex shrink-0 items-center justify-center text-sm font-semibold tabular-nums transition-colors",
          rank === undefined
            ? "h-8 min-w-14 gap-0.5 rounded-full pl-2 pr-3"
            : "h-14 w-14 flex-col rounded-2xl leading-tight",
          upvoted
            ? "bg-accent text-on-accent"
            : "bg-subtle text-accent-text hover:bg-skeleton"
        )}
      >
        <ChevronUp className="h-4 w-4" strokeWidth={2.4} />
        {upvoteCount}
      </button>
    </article>
  );
}
