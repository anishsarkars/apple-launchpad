"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronUp } from "lucide-react";
import type { AppSummary } from "@/lib/types";
import { cn, getPlatformNames, PRICING_LABELS } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

export function AppCard({
  app,
  isAuthenticated = false,
}: {
  app: AppSummary;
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
          "relative z-10 inline-flex h-8 min-w-14 shrink-0 items-center justify-center gap-0.5 rounded-full pl-2 pr-3 text-sm font-semibold tabular-nums transition-colors",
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
