import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getListingPayment } from "@/lib/billing/listing";
import { getOrder, getUserSubmissions, type OrderRecord } from "@/lib/db";
import { PayButton, PendingOrderRefresh } from "@/components/billing/checkout";
import { LaunchKit } from "@/components/launches/launch-kit";
import { WeekSelect } from "@/components/launches/week-select";
import {
  formatLaunchDay,
  formatTimeLeft,
  formatWeek,
  getBookableWeeks,
  getLaunchPhase,
  getPlannedWeek,
} from "@/lib/launch";
import type { SubmissionRecord } from "@/lib/types";
import { getSiteUrl } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = { title: "My apps" };

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  pending: "In review",
  approved: "Listed",
  rejected: "Needs changes",
  unpublished: "Not listed",
};

function describeStatus({ status, app }: SubmissionRecord): string {
  if (status !== "approved" || !app.launchWeek) return STATUS_LABEL[status];
  const phase = getLaunchPhase(app.launchWeek);
  if (phase === "upcoming") return `Launches ${formatLaunchDay(app.launchWeek)}`;
  return phase === "live"
    ? `Launch week · ${formatTimeLeft(app.launchWeek)}`
    : `Launched ${formatWeek(app.launchWeek)}`;
}

/** False once an app has been live, even if it was taken down later. */
function canMoveLaunch({ app }: SubmissionRecord): boolean {
  return !app.publishedAt || new Date(app.publishedAt) > new Date();
}

const ORDER_MESSAGE: Record<OrderRecord["status"], string> = {
  pending: "Waiting for your payment to be confirmed. This usually takes a few seconds.",
  paid: "Payment received. Your app is in review.",
  failed: "The payment did not go through, so your app is still a draft. You can try again below.",
  refunded: "This payment was refunded.",
  duplicate: "This app was already paid for. We will refund the second payment.",
};

const SECONDARY_BUTTON =
  "rounded-full bg-subtle px-5 py-2 text-sm font-medium hover:bg-skeleton";

async function SubmissionsLoader({ searchParams }: { searchParams: SearchParams }) {
  await io();
  const { order: orderId } = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    const next =
      typeof orderId === "string" ? `/submissions?order=${orderId}` : "/submissions";
    redirect(`/auth/login?next=${encodeURIComponent(next)}`);
  }

  const order =
    typeof orderId === "string" ? await getOrder(orderId, user.id) : null;
  const submissions = await getUserSubmissions(user.id);
  const payments = await Promise.all(
    submissions.map((sub) => getListingPayment(user, sub.app))
  );

  return (
    <>
      {order && (
        <p role="status" className="mb-8 rounded-2xl bg-faint px-5 py-4 text-[15px]">
          {ORDER_MESSAGE[order.status]}
          {order.status === "pending" && <PendingOrderRefresh />}
        </p>
      )}

      {submissions.length === 0 && (
        <div className="rounded-2xl bg-faint px-6 py-16 text-center">
          <p className="text-xl font-semibold">No apps yet</p>
          <Link
            href="/submit"
            className="mt-2 inline-block text-accent-text hover:underline"
          >
            Launch your first app
          </Link>
        </div>
      )}

      <ul>
        {submissions.map((sub, i) => {
          const payment = payments[i];
          const canEdit =
            ["draft", "pending", "rejected"].includes(sub.status) ||
            sub.app.developerFull.isVerified;
          return (
            <li
              key={sub.id}
              className="flex flex-col gap-4 border-b border-line py-5 sm:flex-row sm:flex-wrap sm:items-center"
            >
              <img
                src={sub.app.iconUrl}
                alt=""
                className="h-16 w-16 shrink-0 rounded-[15px] object-cover"
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/apps/${sub.app.slug}`}
                  className="text-[17px] font-semibold tracking-[-0.015em] hover:underline"
                >
                  {sub.app.name}
                </Link>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {describeStatus(sub)}
                  {payment.state === "open" && " · Not paid yet"}
                  {payment.state === "closed" && " · Payments open soon"}
                </p>
                {sub.reviewerNotes && (
                  <p className="mt-2 text-sm">
                    <span className="font-medium">From the reviewer:</span>{" "}
                    {sub.reviewerNotes}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {canMoveLaunch(sub) && (
                  <WeekSelect
                    key={getPlannedWeek(sub.app.launchWeek)}
                    appId={sub.app.id}
                    appName={sub.app.name}
                    value={getPlannedWeek(sub.app.launchWeek)}
                    weeks={getBookableWeeks()}
                  />
                )}
                {canEdit && (
                  <Link href={`/apps/${sub.app.slug}/edit`} className={SECONDARY_BUTTON}>
                    {sub.status === "rejected" ? "Edit and resubmit" : "Edit"}
                  </Link>
                )}
                {payment.state === "open" && (
                  <PayButton appId={sub.app.id} price={payment.price} />
                )}
              </div>
              {sub.status === "approved" && (
                <LaunchKit
                  slug={sub.app.slug}
                  name={sub.app.name}
                  siteUrl={getSiteUrl()}
                />
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function SubmissionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
      <PageHeader title="My apps" />
      <Suspense fallback={<div className="h-48 rounded-2xl bg-faint" />}>
        <SubmissionsLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
