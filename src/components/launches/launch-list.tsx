import Link from "next/link";
import { NotifyButton } from "@/components/launches/notify-button";
import { AppCard } from "@/components/ui/app-card";
import type { LaunchEntry, PastWeek, UpcomingLaunch } from "@/lib/db";
import { formatLaunchDay, formatWeek } from "@/lib/launch";

export function LaunchList({
  launches,
  isAuthenticated,
}: {
  launches: LaunchEntry[];
  isAuthenticated: boolean;
}) {
  return (
    <ol>
      {launches.map(({ app, rank }) => (
        <li key={app.id}>
          <AppCard app={app} rank={rank} isAuthenticated={isAuthenticated} />
        </li>
      ))}
    </ol>
  );
}

export function EmptyWeek({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-6 rounded-3xl bg-faint px-6 py-14 text-center">
      <p className="text-xl font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-ink-muted">{text}</p>
      <Link
        href="/submit"
        className="mt-5 inline-block rounded-full bg-accent px-5 py-2 text-[15px] font-medium text-on-accent hover:bg-accent-hover"
      >
        Launch your app
      </Link>
    </div>
  );
}

export function UpcomingList({
  launches,
  isAuthenticated,
}: {
  launches: UpcomingLaunch[];
  isAuthenticated: boolean;
}) {
  return (
    <ul>
      {launches.map(({ app, followers, isFollowing }) => (
        <li
          key={app.id}
          className="relative flex items-center gap-4 border-b border-line py-4"
        >
          <img
            src={app.iconUrl}
            alt=""
            className="h-16 w-16 shrink-0 rounded-[15px] object-cover"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[17px] font-semibold tracking-[-0.015em]">
              <Link
                href={`/apps/${app.slug}`}
                className="after:absolute after:inset-0 after:content-['']"
              >
                {app.name}
              </Link>
            </h3>
            <p className="truncate text-sm text-ink-muted">{app.tagline}</p>
            {followers > 0 && (
              <p className="mt-0.5 text-xs text-ink-faint">
                {followers} waiting for the launch
              </p>
            )}
          </div>
          <NotifyButton
            appId={app.id}
            appSlug={app.slug}
            appName={app.name}
            initialFollowing={isFollowing}
            isAuthenticated={isAuthenticated}
          />
        </li>
      ))}
    </ul>
  );
}

const PLACE = ["bg-gold", "bg-silver", "bg-bronze"];

/** The top three of a closed week. */
export function Winners({ past }: { past: PastWeek }) {
  return (
    <ol className="space-y-1">
      {past.winners.map(({ app, rank, votes }) => (
        <li key={app.id}>
          <Link
            href={`/apps/${app.slug}`}
            className="-mx-2 flex items-center gap-3 rounded-xl p-2 hover:bg-subtle"
          >
            <span className="relative shrink-0">
              <img
                src={app.iconUrl}
                alt=""
                className="h-11 w-11 rounded-[11px] object-cover"
              />
              <span
                className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-on-medal ${PLACE[rank - 1] ?? "bg-silver"}`}
              >
                <span className="sr-only">Place </span>
                {rank}
              </span>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-medium">
                {app.name}
              </span>
              <span className="block text-xs text-ink-muted">
                {votes} {votes === 1 ? "upvote" : "upvotes"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function PastWeeks({ weeks }: { weeks: PastWeek[] }) {
  if (weeks.length === 0) return null;
  return (
    <section className="mt-16">
      <h2 className="text-2xl font-semibold tracking-[-0.025em]">Past weeks</h2>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {weeks.map((past) => (
          <div key={past.week} className="rounded-3xl bg-faint p-6">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3 className="text-[15px] font-semibold">
                {formatWeek(past.week)}
              </h3>
              <Link
                href={`/launches/${past.week}`}
                aria-label={`Results for ${formatWeek(past.week)}`}
                className="shrink-0 text-sm text-accent-text hover:underline"
              >
                {past.total === 1 ? "1 app" : `All ${past.total} apps`}
              </Link>
            </div>
            <Winners past={past} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Upcoming launches under a heading for each launch day. */
export function UpcomingWeeks({
  launches,
  isAuthenticated,
}: {
  launches: UpcomingLaunch[];
  isAuthenticated: boolean;
}) {
  const weeks = [...new Set(launches.map((l) => l.week))];
  return weeks.map((week) => (
    <section key={week} className="mb-12">
      <h2 className="border-b border-line pb-3 text-xl font-semibold tracking-[-0.02em]">
        {formatLaunchDay(week)}
      </h2>
      <UpcomingList
        launches={launches.filter((l) => l.week === week)}
        isAuthenticated={isAuthenticated}
      />
    </section>
  ));
}
