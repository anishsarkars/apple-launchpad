import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { NotifyButton } from "@/components/launches/notify-button";
import { AppCard } from "@/components/ui/app-card";
import { Section, TILE } from "@/components/ui/tile";
import type { LaunchEntry, PastWeek, UpcomingLaunch } from "@/lib/db";
import { formatLaunchDay, formatWeek } from "@/lib/launch";
import type { ListingOffer } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export function LaunchGrid({
  launches,
  isAuthenticated,
  children,
}: {
  launches: LaunchEntry[];
  isAuthenticated: boolean;
  /** A last tile, after the apps. */
  children?: React.ReactNode;
}) {
  return (
    <ol className="tiles">
      {launches.map(({ app, rank }) => (
        <li key={app.id}>
          <AppCard app={app} rank={rank} isAuthenticated={isAuthenticated} />
        </li>
      ))}
      {children && <li>{children}</li>}
    </ol>
  );
}

/** The current price, as the last tile of the launch board. */
export function LaunchYoursTile({ offer }: { offer: ListingOffer }) {
  return (
    <Link href="/submit" className={cn(TILE, "bg-accent text-on-accent")}>
      <span className="label flex h-5 items-center justify-between">
        Your app
        <ArrowUpRight
          className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          strokeWidth={1.6}
          aria-hidden
        />
      </span>
      <span className="flex min-h-0 flex-1 items-center justify-center text-[clamp(3.5rem,9vw,7.5rem)] font-medium tracking-[-0.06em]">
        ${offer.price}
      </span>
      <span className="text-[15px] font-medium leading-tight tracking-[-0.01em] sm:text-[17px]">
        Launch your app
      </span>
      <span className="mt-1 text-[13px] opacity-70">
        {offer.slotsLeft === null
          ? "One payment, no subscription"
          : `${offer.slotsLeft} left, then $${offer.nextPrice}`}
      </span>
    </Link>
  );
}

export function EmptyWeek({
  title,
  text,
  showButton = true,
}: {
  title: string;
  text: string;
  showButton?: boolean;
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-md bg-surface px-6 py-14 text-center">
      <p className="text-2xl font-medium tracking-[-0.03em]">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-ink-muted">{text}</p>
      {showButton && (
        <Link
          href="/submit"
          className="mt-6 rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover"
        >
          Launch your app
        </Link>
      )}
    </div>
  );
}

export function UpcomingGrid({
  launches,
  isAuthenticated,
}: {
  launches: UpcomingLaunch[];
  isAuthenticated: boolean;
}) {
  return (
    <ul className="tiles">
      {launches.map(({ app, week, followers, isFollowing }) => (
        <li key={app.id}>
          <AppCard
            app={app}
            label={
              followers > 0
                ? `${followers} waiting`
                : formatLaunchDay(week).replace("Monday, ", "")
            }
            action={
              <NotifyButton
                appId={app.id}
                appSlug={app.slug}
                appName={app.name}
                initialFollowing={isFollowing}
                isAuthenticated={isAuthenticated}
              />
            }
          />
        </li>
      ))}
    </ul>
  );
}

/** The top three of a closed week, with the votes that decided it. */
export function WinnersGrid({ past }: { past: PastWeek }) {
  return (
    <ol className="tiles">
      {past.winners.map(({ app, rank, votes }) => (
        <li key={app.id}>
          <AppCard
            app={app}
            rank={rank}
            action={
              <span className="shrink-0 text-[13px] tabular-nums text-ink-muted">
                {votes}
                <span className="sr-only sm:not-sr-only">
                  {votes === 1 ? " upvote" : " upvotes"}
                </span>
              </span>
            }
          />
        </li>
      ))}
    </ol>
  );
}

export function PastWeeks({ weeks }: { weeks: PastWeek[] }) {
  return weeks.map((past) => (
    <Section
      key={past.week}
      title={formatWeek(past.week)}
      href={`/launches/${past.week}`}
      linkLabel={past.total === 1 ? "1 app" : `All ${past.total} apps`}
    >
      <WinnersGrid past={past} />
    </Section>
  ));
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
  return weeks.map((week) => {
    const apps = launches.filter((l) => l.week === week);
    return (
      <Section key={week} title={formatLaunchDay(week)} count={apps.length}>
        <UpcomingGrid launches={apps} isAuthenticated={isAuthenticated} />
      </Section>
    );
  });
}
