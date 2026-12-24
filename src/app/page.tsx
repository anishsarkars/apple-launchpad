import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getCurrentOffer,
  getHomeDiscoveryData,
  getHomepageConfig,
  getLaunches,
  getPastWeeks,
  getUpcomingLaunches,
} from "@/lib/db";
import {
  addWeeks,
  formatLaunchDay,
  formatTimeLeft,
  formatWeek,
  getCurrentWeek,
} from "@/lib/launch";
import { EmptyWeek, LaunchList, Winners } from "@/components/launches/launch-list";
import { AppCard } from "@/components/ui/app-card";
import type { AppSummary } from "@/lib/types";

function Section({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-16">
      <div className="flex items-baseline justify-between border-b border-line pb-3">
        <h2 className="text-2xl font-semibold tracking-[-0.025em]">{title}</h2>
        {href && (
          <Link
            href={href}
            aria-label={`See all: ${title}`}
            className="text-[15px] text-accent-text hover:underline"
          >
            See all
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function AppSection({
  title,
  href,
  apps,
  isAuthenticated,
}: {
  title: string;
  href?: string;
  apps: AppSummary[];
  isAuthenticated: boolean;
}) {
  if (apps.length === 0) return null;
  return (
    <Section title={title} href={href}>
      <div className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
        {apps.map((app) => (
          <AppCard key={app.id} app={app} isAuthenticated={isAuthenticated} />
        ))}
      </div>
    </Section>
  );
}

async function HomeSections() {
  await io();
  const user = await getCurrentUser();
  const [data, config] = await Promise.all([
    getHomeDiscoveryData(user?.id),
    getHomepageConfig(),
  ]);

  const sections = [
    { show: config.showFeatured, title: "Featured", apps: data.featured },
    {
      show: config.showTrending,
      title: "Popular this week",
      href: "/directory?sort=trending",
      apps: data.trendingThisWeek,
    },
    {
      show: config.showPopularMac,
      title: "Mac apps",
      href: "/directory?platform=macos",
      apps: data.popularMac,
    },
    {
      show: config.showPopularMobile,
      title: "iOS apps",
      href: "/directory?platform=ios",
      apps: data.popularMobile,
    },
    {
      show: config.showRecentlyAdded,
      title: "New",
      href: "/directory?sort=recent",
      apps: data.recentlyAdded,
    },
    { show: config.showHiddenGems, title: "Hidden gems", apps: data.hiddenGems },
  ].filter((section) => section.show && section.apps.length > 0);

  return (
    <>
      {sections.map(({ title, href, apps }) => (
        <AppSection
          key={title}
          title={title}
          href={href}
          apps={apps}
          isAuthenticated={Boolean(user)}
        />
      ))}
      {config.showCollections && data.curatedCollections.length > 0 && (
        <Section title="Collections" href="/collections">
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {data.curatedCollections.map((col) => (
              <Link
                key={col.id}
                href={`/collections/${col.slug}`}
                className="rounded-2xl bg-faint p-6 hover:bg-subtle"
              >
                <h3 className="text-[17px] font-semibold">{col.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
                  {col.description}
                </p>
                <p className="mt-3 text-xs text-ink-faint">
                  {col.appCount} {col.appCount === 1 ? "app" : "apps"}
                </p>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

function AsideCard({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-faint p-6">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{title}</h2>
        <Link
          href={href}
          aria-label={`See all: ${title}`}
          className="text-sm text-accent-text hover:underline"
        >
          See all
        </Link>
      </div>
      {children}
    </section>
  );
}

async function LaunchBoard() {
  await io();
  const user = await getCurrentUser();
  const week = getCurrentWeek();
  const [launches, [lastWeek], upcoming, offer] = await Promise.all([
    getLaunches(week, user?.id, 15),
    getPastWeeks(1),
    getUpcomingLaunches(user?.id, { limit: 4 }),
    getCurrentOffer(),
  ]);

  return (
    <div className="mt-14 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-line pb-3">
          <h2 className="text-2xl font-semibold tracking-[-0.025em]">
            Launching this week
          </h2>
          <p className="text-[15px] text-ink-muted">
            {formatWeek(week)} · {formatTimeLeft(week)}
          </p>
        </div>
        {launches.length > 0 ? (
          <>
            <LaunchList launches={launches} isAuthenticated={Boolean(user)} />
            <Link
              href="/launches"
              className="mt-5 inline-block text-[15px] text-accent-text hover:underline"
            >
              All launches and past weeks
            </Link>
          </>
        ) : (
          <EmptyWeek
            title="No launches this week"
            text={`The next ones go live on ${formatLaunchDay(addWeeks(week, 1))}.`}
          />
        )}
      </section>

      <aside className="space-y-4">
        <section className="rounded-3xl bg-faint p-6">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em]">
            Launch your app
          </h2>
          <p className="mt-2 text-3xl font-semibold tracking-[-0.03em]">
            ${offer.price}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {offer.slotsLeft === null
              ? "One payment. No subscription."
              : `${offer.slotsLeft} left at this price, then $${offer.nextPrice}.`}
          </p>
          <Link
            href="/submit"
            className="mt-4 block rounded-full bg-accent py-2 text-center text-[15px] font-medium text-on-accent hover:bg-accent-hover"
          >
            Choose a week
          </Link>
        </section>
        {lastWeek && (
          <AsideCard title="Latest winners" href={`/launches/${lastWeek.week}`}>
            <Winners past={lastWeek} />
          </AsideCard>
        )}
        {upcoming.length > 0 && (
          <AsideCard title="Coming up" href="/launches/upcoming">
            <ul className="space-y-1">
              {upcoming.map(({ app, week: launchWeek }) => (
                <li key={app.id}>
                  <Link
                    href={`/apps/${app.slug}`}
                    className="-mx-2 flex items-center gap-3 rounded-xl p-2 hover:bg-subtle"
                  >
                    <img
                      src={app.iconUrl}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-[11px] object-cover"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-medium">
                        {app.name}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {formatLaunchDay(launchWeek)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </AsideCard>
        )}
      </aside>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <section className="pt-14 text-center sm:pt-20">
        <h1 className="mx-auto max-w-3xl text-balance text-[2.75rem] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-6xl">
          New Mac and iOS apps, every Monday.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-balance text-xl text-ink-muted">
          Upvote the ones you love. The top three win the week.
        </p>
      </section>

      <Suspense fallback={<div className="mt-14 h-[36rem] rounded-3xl bg-faint" />}>
        <LaunchBoard />
      </Suspense>
      <Suspense>
        <HomeSections />
      </Suspense>
    </div>
  );
}
