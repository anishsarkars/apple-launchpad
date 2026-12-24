import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import {
  PendingOrderRefresh,
  PlanPicker,
} from "@/components/billing/promote-client";
import { getCurrentUser } from "@/lib/auth/session";
import { getPlanOffers, isBillingConfigured } from "@/lib/billing/dodo";
import {
  canPromoteApp,
  getAppBySlug,
  getOrder,
  getPromotionEnd,
  type OrderRecord,
} from "@/lib/db";

export const metadata: Metadata = { title: "Promote your app" };

const ORDER_MESSAGES: Record<OrderRecord["status"], string> = {
  paid: "Payment received. Your promotion is active.",
  pending:
    "We're waiting for your payment to be confirmed. This page updates by itself.",
  failed: "The payment did not go through. You can try again below.",
  refunded: "This payment was refunded and its promotion has ended.",
};

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ order?: string | string[] }>;
};

async function PromoteLoader({ params, searchParams }: PageProps) {
  await io();
  const { slug } = await params;
  const { order: orderId } = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    const here = `/apps/${slug}/promote${typeof orderId === "string" ? `?order=${orderId}` : ""}`;
    redirect(`/auth/login?next=${encodeURIComponent(here)}`);
  }

  const app = await getAppBySlug(slug, user);
  if (!app || !isBillingConfigured() || !canPromoteApp(user, app)) notFound();

  const [order, promotedUntil, plans] = await Promise.all([
    typeof orderId === "string" ? getOrder(orderId, user.id) : null,
    getPromotionEnd(app.id),
    getPlanOffers(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-ink-soft">
          Promote {app.name}
        </h1>
        <p className="mt-1.5 text-sm text-ink-cool">
          Your app appears first in the Featured section on the home page, with
          a “Promoted” label.
        </p>
      </div>

      {order && (
        <div
          role="status"
          className="rounded-2xl border border-line-bold bg-shell px-4 py-3 text-sm text-ink-soft"
        >
          {ORDER_MESSAGES[order.status]}
          {order.status === "pending" && <PendingOrderRefresh />}
        </div>
      )}

      {promotedUntil && (
        <p className="text-sm text-ink-soft">
          Promoted until{" "}
          <strong>
            {new Date(promotedUntil).toLocaleDateString("en-US", {
              dateStyle: "long",
              timeZone: "UTC",
            })}
          </strong>
          . Buying more time adds it to the end.
        </p>
      )}

      {plans.length > 0 ? (
        <PlanPicker appId={app.id} plans={plans} />
      ) : (
        <p className="text-sm text-ink-cool">
          Promotions are not available right now. Please try again later.
        </p>
      )}

      <Link
        href={`/apps/${app.slug}`}
        className="inline-block text-xs font-semibold text-ink-soft underline"
      >
        Back to {app.name}
      </Link>
    </div>
  );
}

export default function PromotePage(props: PageProps) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="h-64 rounded-3xl bg-shell" />}>
        <PromoteLoader {...props} />
      </Suspense>
    </div>
  );
}
