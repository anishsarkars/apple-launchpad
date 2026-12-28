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
import {
  EmptyWeek,
  LaunchGrid,
  LaunchYoursTile,
  UpcomingGrid,
  WinnersGrid,
} from "@/components/launches/launch-list";
import { AppCard } from "@/components/ui/app-card";
import { PageHeader } from "@/components/ui/page-header";
import { GroupTile, Section, TilesSkeleton } from "@/components/ui/tile";

const TITLE = "New this week";
const INTRO =
  "Mac and iOS apps launch here every Monday. Vote until Sunday. The top three win.";

async function Home() {
  await io();
  const user = await getCurrentUser();
  const week = getCurrentWeek();
  const [launches, [lastWeek], upcoming, offer, data, config] =
    await Promise.all([
      getLaunches(week, user?.id, 24),
      getPastWeeks(1),
      getUpcomingLaunches(user?.id, { limit: 3 }),
      getCurrentOffer(),
      getHomeDiscoveryData(user?.id),
      getHomepageConfig(),
    ]);
  const isAuthenticated = Boolean(user);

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
  ].filter((section) => section.show);

  // New faces first. A section with nothing new to show is left out.
  const shown = new Set(
    [...launches, ...(lastWeek?.winners ?? [])].map(({ app }) => app.id)
  );
  const visible = sections.flatMap(({ title, href, apps }) => {
    const fresh = apps.filter((app) => !shown.has(app.id));
    if (fresh.length === 0) return [];
    const row = [...new Set([...fresh, ...apps])].slice(0, 3);
    row.forEach((app) => shown.add(app.id));
    return [{ title, href, apps: row }];
  });

  return (
    <>
      <PageHeader
        title={TITLE}
        count={launches.length || undefined}
        subtitle={
          <>
            <p>{INTRO}</p>
            <p className="label mt-4 text-ink">
              {formatWeek(week)} · {formatTimeLeft(week)}
            </p>
          </>
        }
      />
      {launches.length > 0 ? (
        <LaunchGrid launches={launches} isAuthenticated={isAuthenticated}>
          <LaunchYoursTile offer={offer} />
        </LaunchGrid>
      ) : (
        <div className="tiles">
          <div className="col-span-2 grid">
            <EmptyWeek
              title="No launches this week"
              showButton={false}
              text={`The next ones go live on ${formatLaunchDay(addWeeks(week, 1))}.`}
            />
          </div>
          <LaunchYoursTile offer={offer} />
        </div>
      )}

      {upcoming.length > 0 && (
        <Section title="Coming up" href="/launches/upcoming">
          <UpcomingGrid launches={upcoming} isAuthenticated={isAuthenticated} />
        </Section>
      )}
      {lastWeek && (
        <Section title="Latest winners" href={`/launches/${lastWeek.week}`}>
          <WinnersGrid past={lastWeek} />
        </Section>
      )}
      {visible.map(({ title, href, apps }) => (
        <Section key={title} title={title} href={href}>
          <div className="tiles">
            {apps.map((app) => (
              <AppCard key={app.id} app={app} isAuthenticated={isAuthenticated} />
            ))}
          </div>
        </Section>
      ))}
      {config.showCollections && data.curatedCollections.length > 0 && (
        <Section title="Collections" href="/collections">
          <div className="tiles">
            {data.curatedCollections.slice(0, 3).map((col) => (
              <GroupTile
                key={col.id}
                href={`/collections/${col.slug}`}
                label={`${col.appCount} ${col.appCount === 1 ? "app" : "apps"}`}
                title={col.title}
                covers={col.covers}
              />
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <Suspense
        fallback={
          <>
            <PageHeader title={TITLE} subtitle={INTRO} />
            <TilesSkeleton />
          </>
        }
      >
        <Home />
      </Suspense>
    </div>
  );
}
