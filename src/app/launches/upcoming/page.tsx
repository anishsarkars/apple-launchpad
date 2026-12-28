import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getUpcomingLaunches } from "@/lib/db";
import { EmptyWeek, UpcomingWeeks } from "@/components/launches/launch-list";
import { LaunchTabs } from "@/components/launches/launch-tabs";
import { TilesSkeleton } from "@/components/ui/tile";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Coming up",
  description: "Mac and iOS apps that launch in the next weeks.",
};

async function Upcoming() {
  await io();
  const user = await getCurrentUser();
  const launches = await getUpcomingLaunches(user?.id);
  return launches.length > 0 ? (
    <UpcomingWeeks launches={launches} isAuthenticated={Boolean(user)} />
  ) : (
    <EmptyWeek
      title="Nothing scheduled yet"
      text="Pick a week and be the first on the list."
    />
  );
}

export default function UpcomingPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <PageHeader
        title="Coming up"
        subtitle="Follow an app and we will tell you the day it launches."
      >
        <LaunchTabs active="upcoming" />
      </PageHeader>
      <Suspense fallback={<TilesSkeleton />}>
        <Upcoming />
      </Suspense>
    </div>
  );
}
