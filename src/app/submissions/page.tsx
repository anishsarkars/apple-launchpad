import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserSubmissions } from "@/lib/db";
import { formatRelativeDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My Submissions",
};

const STATUS_BADGE: Record<string, string> = {
  draft: "border-[#DDDDDD] bg-[#F7F7F7] text-[#6B7280]",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  rejected: "border-red-200 bg-red-50 text-red-700",
  unpublished: "border-[#DDDDDD] bg-[#F7F7F7] text-[#6B7280]",
};

async function SubmissionsLoader() {
  await io();
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/submissions");

  const submissions = getUserSubmissions(user.id);

  if (submissions.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#DDDDDD] bg-[#F7F7F7] p-12 text-center space-y-4">
        <p className="text-sm font-semibold text-[#18181B]">
          You haven&rsquo;t submitted any applications yet
        </p>
        <Link
          href="/submit"
          className="inline-flex rounded-full bg-[#18181B] text-white hover:bg-[#27272A] px-6 py-2.5 text-xs font-bold"
        >
          Submit your first app
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {submissions.map((sub) => (
        <div
          key={sub.id}
          className="flex flex-col gap-4 rounded-2xl border border-[#DDDDDD] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3.5">
            <img
              src={sub.app.iconUrl}
              alt={sub.app.name}
              className="h-12 w-12 rounded-xl border border-[#ECEEF2] object-cover"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/apps/${sub.app.slug}`}
                  className="text-[15.5px] font-bold text-[#18181B] hover:text-[#18181B]"
                >
                  {sub.app.name}
                </Link>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                    STATUS_BADGE[sub.status] || STATUS_BADGE.draft
                  }`}
                >
                  {sub.status}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#6B7280]">{sub.app.tagline}</p>
              <p className="mt-1 text-[11px] text-[#B0B0B0]">
                Updated {formatRelativeDate(sub.updatedAt)}
              </p>
              {sub.reviewerNotes && (
                <p className="mt-2 rounded-xl border border-[#ECEEF2] bg-[#F7F7F7] px-3 py-2 text-xs text-[#18181B]">
                  <strong>Reviewer note:</strong> {sub.reviewerNotes}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <Link
              href={`/apps/${sub.app.slug}`}
              className="rounded-full border border-[#DDDDDD] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:border-[#18181B]"
            >
              View
            </Link>
            {(sub.status === "draft" ||
              sub.status === "pending" ||
              sub.app.developerFull.isVerified) && (
              <Link
                href={`/apps/${sub.app.slug}/edit`}
                className="rounded-full bg-[#18181B] px-4 py-2 text-xs font-semibold text-white"
              >
                Edit
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SubmissionsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-[-0.025em] text-[#18181B]">
            My Submissions
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Track review status and edit your submitted applications.
          </p>
        </div>
        <Link
          href="/submit"
          className="rounded-full bg-[#18181B] text-white hover:bg-[#27272A] px-5 py-2.5 text-xs font-bold"
        >
          + Submit an App
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="h-48 rounded-2xl bg-[#F7F7F7]" />
        }
      >
        <SubmissionsLoader />
      </Suspense>
    </div>
  );
}
