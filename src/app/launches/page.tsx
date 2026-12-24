import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getLaunches, getPastWeeks } from "@/lib/db";
import { addWeeks, formatLaunchDay, formatTimeLeft, formatWeek, getCurrentWeek } from "@/lib/launch";
import { EmptyWeek, LaunchList, PastWeeks } from "@/components/launches/launch-list";
import { LaunchTabs } from "@/components/launches/launch-tabs";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Launches",
  description: "New Mac and iOS apps launch every Monday. Upvote your favourites.",
};

async function ThisWeek() {
  await io();
  const user = await getCurrentUser();
  const week = getCurrentWeek();
  const [launches, past] = await Promise.all([
    getLaunches(week, user?.id),
    getPastWeeks(),
  ]);
  return (
    <>
      <p className="border-b border-line pb-4 text-[15px] text-ink-muted">
        <span className="font-medium text-ink">{formatWeek(week)}</span>
        {" · "}
        {formatTimeLeft(week)}
      </p>
      {launches.length > 0 ? (
        <LaunchList launches={launches} isAuthenticated={Boolean(user)} />
      ) : (
        <EmptyWeek
          title="No launches this week"
          text={`The next ones go live on ${formatLaunchDay(addWeeks(week, 1))}.`}
        />
      )}
      <PastWeeks weeks={past} />
    </>
  );
}

export default function LaunchesPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
      <PageHeader
        title="Launches"
        subtitle="New apps every Monday. The three with the most upvotes by Sunday win the week."
      >
        <LaunchTabs active="live" />
      </PageHeader>
      <Suspense fallback={<div className="h-96 rounded-3xl bg-faint" />}>
        <ThisWeek />
      </Suspense>
    </div>
  );
}
