import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getLaunches } from "@/lib/db";
import { addWeeks, formatWeek, getLaunchPhase, isLaunchWeek } from "@/lib/launch";
import { EmptyWeek, LaunchGrid } from "@/components/launches/launch-list";
import { TilesSkeleton } from "@/components/ui/tile";
import { PageHeader } from "@/components/ui/page-header";

type Params = Promise<{ week: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { week } = await params;
  return {
    title: isLaunchWeek(week) ? `Launches, ${formatWeek(week)}` : "Launches",
  };
}

async function WeekResults({ params }: { params: Params }) {
  await io();
  const { week } = await params;
  if (!isLaunchWeek(week)) notFound();
  const phase = getLaunchPhase(week);
  if (phase === "live") redirect("/launches");
  if (phase === "upcoming") redirect("/launches/upcoming");

  const user = await getCurrentUser();
  const launches = await getLaunches(week, user?.id);
  const next = addWeeks(week, 1);
  return (
    <>
      <PageHeader
        title={formatWeek(week)}
        subtitle={`Final results from ${week.slice(0, 4)}. The order counts upvotes from the launch week only.`}
      />
      {launches.length > 0 ? (
        <LaunchGrid launches={launches} isAuthenticated={Boolean(user)} />
      ) : (
        <EmptyWeek
          title="No launches that week"
          text="Try the week before or after."
        />
      )}
      <nav
        aria-label="Weeks"
        className="mt-8 flex justify-between gap-4 text-[15px] text-accent-text"
      >
        <Link href={`/launches/${addWeeks(week, -1)}`} className="hover:underline">
          Week before
        </Link>
        <Link
          href={getLaunchPhase(next) === "live" ? "/launches" : `/launches/${next}`}
          className="hover:underline"
        >
          Week after
        </Link>
      </nav>
    </>
  );
}

export default function WeekPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <Suspense fallback={<TilesSkeleton />}>
        <WeekResults params={params} />
      </Suspense>
    </div>
  );
}
