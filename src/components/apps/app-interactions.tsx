"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUp,
  Check,
  Flag,
  FolderPlus,
  Heart,
  Plus,
  Share2,
  X,
} from "lucide-react";
import type { Collection } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

export function AppInteractions({
  appId,
  appSlug,
  appName,
  initialUpvoted,
  initialUpvoteCount,
  initialBookmarked,
  isAuthenticated,
  userCollections,
}: {
  appId: string;
  appSlug: string;
  appName: string;
  initialUpvoted: boolean;
  initialUpvoteCount: number;
  initialBookmarked: boolean;
  isAuthenticated: boolean;
  userCollections: Collection[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [upvoted, setUpvoted] = useState(initialUpvoted);
  const [upvoteCount, setUpvoteCount] = useState(initialUpvoteCount);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [collections, setCollections] = useState(userCollections);
  const [colOpen, setColOpen] = useState(false);
  const [newColTitle, setNewColTitle] = useState("");
  const [creatingCol, setCreatingCol] = useState(false);
  const [savedColIds, setSavedColIds] = useState<Set<string>>(new Set());

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Incorrect pricing or metadata");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  function requireAuth() {
    showToast("Please sign in to continue.", "info");
    router.push(`/auth/login?next=/apps/${appSlug}`);
  }

  async function handleUpvote() {
    if (!isAuthenticated) return requireAuth();
    const res = await fetch(`/api/apps/${appId}/vote`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setUpvoted(Boolean(data.upvoted));
      setUpvoteCount(Number(data.upvoteCount));
    } else {
      showToast("Could not update vote.", "error");
    }
  }

  async function handleBookmark() {
    if (!isAuthenticated) return requireAuth();
    const res = await fetch(`/api/apps/${appId}/bookmark`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setBookmarked(Boolean(data.bookmarked));
      showToast(
        data.bookmarked
          ? `Saved ${appName} to wishlist`
          : `Removed ${appName} from saved`,
        "success"
      );
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/apps/${appSlug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: appName, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast("Link copied to clipboard.", "success");
      }
    } catch {
      await navigator.clipboard.writeText(url).catch(() => {});
      showToast("Link copied to clipboard.", "success");
    }
  }

  async function handleAddToCollection(collectionId: string) {
    const res = await fetch(`/api/collections/${collectionId}/apps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appId }),
    });
    if (res.ok) {
      setSavedColIds((prev) => new Set(prev).add(collectionId));
      showToast("Added to collection.", "success");
    } else {
      showToast("Failed to add to collection.", "error");
    }
  }

  async function handleCreateCollection(e: React.FormEvent) {
    e.preventDefault();
    if (!newColTitle.trim() || creatingCol) return;
    setCreatingCol(true);
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newColTitle.trim(),
          description: "",
          isPublic: true,
        }),
      });
      if (res.ok) {
        const { collection } = await res.json();
        setCollections((prev) => [collection, ...prev]);
        setNewColTitle("");
        await handleAddToCollection(collection.id);
      } else {
        const d = await res.json().catch(() => ({}));
        showToast(d.error || "Could not create collection.", "error");
      }
    } finally {
      setCreatingCol(false);
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) return requireAuth();
    setSubmittingReport(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "app",
          targetAppId: appId,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      if (res.ok) {
        setReportOpen(false);
        setReportDetails("");
        showToast("Thank you — your report has been sent to moderators.", "success");
      } else {
        const d = await res.json().catch(() => ({}));
        showToast(d.error || "Could not submit report.", "error");
      }
    } finally {
      setSubmittingReport(false);
    }
  }

  return (
    <div className="relative flex flex-wrap items-center gap-2">
      <button
        suppressHydrationWarning
        type="button"
        onClick={handleUpvote}
        aria-pressed={upvoted}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors tabular-nums",
          upvoted
            ? "border-[#18181B] bg-[#F4F4F5] text-[#18181B]"
            : "border-[#DDDDDD] bg-white text-[#18181B] hover:border-[#18181B]"
        )}
      >
        <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
        <span>{upvoted ? "Upvoted" : "Upvote"}</span>
        <span>· {upvoteCount}</span>
      </button>

      <button
        suppressHydrationWarning
        type="button"
        onClick={handleBookmark}
        aria-pressed={bookmarked}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors",
          bookmarked
            ? "border-[#18181B]/40 bg-[#F4F4F5] text-[#18181B]"
            : "border-[#DDDDDD] bg-white text-[#18181B] hover:border-[#18181B]"
        )}
      >
        <Heart
          className="h-4 w-4"
          fill={bookmarked ? "currentColor" : "none"}
        />
        <span>{bookmarked ? "Saved" : "Save"}</span>
      </button>

      <div className="relative">
        <button
          suppressHydrationWarning
          type="button"
          onClick={() => {
            if (!isAuthenticated) return requireAuth();
            setColOpen(!colOpen);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DDDDDD] bg-white px-4 text-sm font-semibold text-[#18181B] hover:border-[#18181B]"
        >
          <FolderPlus className="h-4 w-4 text-[#6B7280]" />
          <span>Add to collection</span>
        </button>

        {colOpen && (
          <div className="absolute left-0 top-12 z-30 w-72 rounded-2xl border border-[#DDDDDD] bg-white p-3 shadow-[0_8px_28px_rgba(0,0,0,0.12)]">
            <div className="flex items-center justify-between pb-2 border-b border-[#ECEEF2]">
              <span className="text-xs font-bold text-[#18181B]">
                Save to a collection
              </span>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setColOpen(false)}
                className="text-[#6B7280] hover:text-[#18181B]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="my-2 max-h-44 overflow-y-auto space-y-1">
              {collections.length === 0 ? (
                <p className="py-2 text-xs text-[#6B7280]">
                  You have no collections yet. Create one below.
                </p>
              ) : (
                collections.map((c) => {
                  const added = savedColIds.has(c.id);
                  return (
                    <button
                      suppressHydrationWarning
                      key={c.id}
                      type="button"
                      onClick={() => handleAddToCollection(c.id)}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#18181B] hover:bg-[#F7F7F7]"
                    >
                      <span className="truncate">{c.title}</span>
                      {added ? (
                        <Check className="h-3.5 w-3.5 text-[#18181B] shrink-0" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-[#6B7280] shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleCreateCollection}
              className="flex items-center gap-1.5 border-t border-[#ECEEF2] pt-2"
            >
              <input
                suppressHydrationWarning
                type="text"
                value={newColTitle}
                onChange={(e) => setNewColTitle(e.target.value)}
                placeholder="New collection title..."
                className="h-8.5 flex-1 rounded-full border border-[#DDDDDD] bg-[#F7F7F7] px-3 text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
              />
              <button
                suppressHydrationWarning
                type="submit"
                disabled={creatingCol || !newColTitle.trim()}
                className="h-8.5 rounded-full bg-[#18181B] px-3 text-xs font-semibold text-white disabled:opacity-40"
              >
                Create
              </button>
            </form>
          </div>
        )}
      </div>

      <button
        suppressHydrationWarning
        type="button"
        onClick={handleShare}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DDDDDD] bg-white px-4 text-sm font-medium text-[#18181B] hover:border-[#18181B]"
      >
        <Share2 className="h-4 w-4" />
        <span className="hidden sm:inline">Share</span>
      </button>

      <button
        suppressHydrationWarning
        type="button"
        onClick={() => {
          if (!isAuthenticated) return requireAuth();
          setReportOpen(true);
        }}
        title="Report incorrect information"
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DDDDDD] bg-white px-4 text-sm font-medium text-[#6B7280] hover:border-[#18181B] hover:text-[#18181B]"
      >
        <Flag className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Report</span>
      </button>

      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md rounded-2xl border border-[#DDDDDD] bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#18181B]">
                Report an issue with {appName}
              </h3>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setReportOpen(false)}
                className="text-[#6B7280] hover:text-[#18181B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                Reason
              </label>
              <select
                suppressHydrationWarning
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DDDDDD] bg-[#F7F7F7] px-3 text-sm"
              >
                <option>Incorrect pricing or metadata</option>
                <option>Broken or misleading links</option>
                <option>Duplicate application listing</option>
                <option>Spam or inappropriate content</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                Details (optional)
              </label>
              <textarea
                suppressHydrationWarning
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Share what should be corrected or reviewed..."
                className="w-full rounded-xl border border-[#DDDDDD] bg-[#F7F7F7] p-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-full border border-[#DDDDDD] px-4 py-2 text-xs font-semibold text-[#18181B]"
              >
                Cancel
              </button>
              <button
                suppressHydrationWarning
                type="submit"
                disabled={submittingReport}
                className="rounded-full bg-[#18181B] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {submittingReport ? "Submitting..." : "Submit report"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
