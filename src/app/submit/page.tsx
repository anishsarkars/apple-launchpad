import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getListingPayment } from "@/lib/billing/listing";
import { getCategories, getCurrentOffer } from "@/lib/db";
import { getBookableWeeks } from "@/lib/launch";
import { PriceLadder } from "@/components/billing/price-ladder";
import { AppSubmissionWizard } from "@/components/submissions/app-submission-wizard";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Launch your app",
  description: "Launch your Mac or iOS app on Launchpad. Prices start at $9.",
};

async function SubmitLoader() {
  await io();
  const user = await getCurrentUser();
  const offer = await getCurrentOffer();

  if (!user) {
    return (
      <>
        <PriceLadder offer={offer} />
        <ol className="mt-12 grid gap-8 sm:grid-cols-3">
          {[
            ["Add your app", "Name, icon, screenshots and links. Then choose a launch week."],
            ["Pay once", "The price goes up as places are sold, so earlier is cheaper."],
            ["Launch on Monday", "We review it first. Voting runs all week and the top three win a badge."],
          ].map(([title, text]) => (
            <li key={title}>
              <p className="text-[17px] font-semibold">{title}</p>
              <p className="mt-1 text-[15px] text-ink-muted">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex items-center gap-6">
          <Link
            href="/auth/register?next=/submit"
            className="rounded-full bg-accent px-6 py-2.5 font-medium text-on-accent hover:bg-accent-hover"
          >
            Create account
          </Link>
          <Link
            href="/auth/login?next=/submit"
            className="text-accent-text hover:underline"
          >
            Sign in
          </Link>
        </div>
      </>
    );
  }

  const payment = await getListingPayment(user);
  return (
    <>
      <PriceLadder offer={offer} />
      {payment.state !== "open" && (
        <p className="mt-6 rounded-2xl bg-faint px-5 py-4 text-sm text-ink-muted">
          {payment.state === "closed"
            ? "Payments open soon. You can save your app now and pay later."
            : user.role === "admin"
              ? "You are an administrator, so you list apps without paying."
              : "This is a demo, so no payment is taken."}
        </p>
      )}
      <div className="mt-12">
        <AppSubmissionWizard
          categories={await getCategories()}
          mode="create"
          launchWeeks={getBookableWeeks()}
          payment={payment}
        />
      </div>
    </>
  );
}

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
      <PageHeader
        title="Launch your app"
        subtitle="A full launch week, then a permanent place in the directory. For Mac and iOS."
      />
      <Suspense fallback={<div className="h-64 rounded-2xl bg-faint" />}>
        <SubmitLoader />
      </Suspense>
    </div>
  );
}
