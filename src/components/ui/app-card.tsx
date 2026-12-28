"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronUp } from "lucide-react";
import type { AppSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TILE } from "@/components/ui/tile";
import { useToast } from "@/components/ui/toast-provider";

const MEDALS = ["bg-gold", "bg-silver", "bg-bronze"].map(
  (color) => `${color} text-on-medal`
);

export function AppCard({
  app,
  rank,
  label,
  action,
  isAuthenticated = false,
}: {
  app: AppSummary;
  /** Its place in a launch week. */
  rank?: number;
  /** Shown at the top in place of the category. */
  label?: string;
  /** Shown in place of the vote button. */
  action?: React.ReactNode;
  isAuthenticated?: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [upvoted, setUpvoted] = useState(Boolean(app.hasUpvoted));
  const [upvoteCount, setUpvoteCount] = useState(app.upvoteCount);
  const [slide, setSlide] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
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

  const slides = [app.iconUrl, ...app.previews];

  function goTo(next: number) {
    const el = scroller.current;
    if (!el) return;
    const index = (next + slides.length) % slides.length;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: reduced ? "auto" : "smooth",
    });
  }

  return (
    <article className={TILE}>
      <div className="flex h-5 items-center justify-between gap-2">
        <p className="label flex min-w-0 items-center gap-2 text-ink-muted">
          {rank !== undefined && (
            <span
              className={cn(
                "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full tabular-nums",
                MEDALS[rank - 1] ?? "text-ink"
              )}
            >
              <span className="sr-only">Place </span>
              {rank}
            </span>
          )}
          <span className="truncate">{label ?? app.category.name}</span>
        </p>
        {slides.length > 1 && (
          <div className="relative z-20 -mr-1.5 flex shrink-0">
            {slides.map((_, index) => (
              <button
                key={index}
                type="button"
                suppressHydrationWarning
                onClick={() => goTo(index)}
                aria-label={
                  index === 0
                    ? `Show the icon of ${app.name}`
                    : `Show screenshot ${index} of ${app.name}`
                }
                aria-current={slide === index ? "true" : undefined}
                className="flex h-6 w-5 items-center justify-center"
              >
                <span
                  className={cn(
                    "rounded-full transition-all",
                    slide === index
                      ? "h-1.5 w-1.5 bg-ink ring-1 ring-line-hover ring-offset-2 ring-offset-surface"
                      : "h-[3px] w-[3px] bg-ink-ghost"
                  )}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative z-10 -mx-3.5 min-h-0 flex-1 sm:-mx-5">
        <div
          ref={scroller}
          tabIndex={-1}
          onScroll={(e) =>
            setSlide(
              Math.round(
                e.currentTarget.scrollLeft / (e.currentTarget.clientWidth || 1)
              )
            )
          }
          className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {slides.map((src, index) => (
            <Link
              key={`${src}-${index}`}
              href={`/apps/${app.slug}`}
              tabIndex={-1}
              aria-hidden
              draggable={false}
              className="flex h-full w-full shrink-0 snap-center items-center justify-center px-5 py-3 sm:px-10 sm:py-5"
            >
              {index === 0 ? (
                <img
                  src={src}
                  alt=""
                  className="aspect-square w-[52%] max-w-40 rounded-[23%] object-cover drop-shadow-[0_16px_16px_rgb(0_0_0/0.18)] transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
                />
              ) : (
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  className="max-h-full max-w-full rounded-md object-contain shadow-[0_16px_28px_-14px_rgb(0_0_0/0.35)]"
                />
              )}
            </Link>
          ))}
        </div>
        {slides.length > 1 &&
          [
            { step: -1, side: "left-2", name: "Previous", Icon: ArrowLeft },
            { step: 1, side: "right-2", name: "Next", Icon: ArrowRight },
          ].map(({ step, side, name, Icon }) => (
            <button
              key={name}
              type="button"
              suppressHydrationWarning
              onClick={() => goTo(slide + step)}
              aria-label={`${name} picture of ${app.name}`}
              className={cn(
                "absolute top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:flex",
                side
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.4} />
            </button>
          ))}
      </div>

      <div className="flex items-end justify-between gap-2 sm:gap-4">
        <div className="min-w-0">
          <h3 className="text-[15px] font-medium leading-tight tracking-[-0.01em] sm:truncate sm:text-[17px]">
            <Link
              href={`/apps/${app.slug}`}
              className="after:absolute after:inset-0 after:content-['']"
            >
              {app.name}
            </Link>
          </h3>
          <p className="mt-1 hidden truncate text-[13px] text-ink-muted sm:block">
            {app.tagline}
          </p>
        </div>
        {action ?? (
          <button
            type="button"
            suppressHydrationWarning
            onClick={handleUpvote}
            disabled={busyVote}
            aria-label={`${upvoted ? "Remove upvote for" : "Upvote"} ${app.name}, ${upvoteCount}`}
            aria-pressed={upvoted}
            className={cn(
              "relative z-20 inline-flex h-8 min-w-12 shrink-0 items-center justify-center gap-0.5 rounded-full pl-1.5 pr-2.5 text-[13px] font-medium tabular-nums transition-colors",
              upvoted
                ? "bg-accent text-on-accent"
                : "bg-subtle hover:bg-accent hover:text-on-accent"
            )}
          >
            <ChevronUp className="h-4 w-4" strokeWidth={2} />
            {upvoteCount}
          </button>
        )}
      </div>
    </article>
  );
}
