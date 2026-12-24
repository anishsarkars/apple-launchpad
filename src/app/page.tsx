import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getCurrentOffer,
  getHomeDiscoveryData,
  getHomepageConfig,
} from "@/lib/db";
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
      {sections.length === 0 && (
        <div className="mt-16 rounded-2xl bg-faint px-6 py-16 text-center">
          <p className="text-xl font-semibold">No apps yet</p>
          <p className="mt-1 text-ink-muted">Yours could be the first.</p>
        </div>
      )}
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

async function OfferLine() {
  await io();
  const offer = await getCurrentOffer();
  return (
    <>
      Listing costs ${offer.price}
      {offer.slotsLeft !== null &&
        `. ${offer.slotsLeft} left before it goes to $${offer.nextPrice}`}
      .
    </>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <section className="pt-20 text-center sm:pt-24">
        <h1 className="text-balance text-5xl font-semibold leading-[1.05] tracking-[-0.04em] sm:text-6xl">
          Great apps for Mac and iOS.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-balance text-xl text-ink-muted">
          Discover well-made apps, straight from the people who build them.
        </p>
        <div className="mt-8 flex items-center justify-center gap-6 text-[17px]">
          <Link
            href="/submit"
            className="rounded-full bg-accent px-6 py-2.5 font-medium text-on-accent hover:bg-accent-hover"
          >
            List your app
          </Link>
          <Link href="/directory" className="text-accent-text hover:underline">
            Browse all
          </Link>
        </div>
        <p className="mt-5 min-h-5 text-sm text-ink-muted">
          <Suspense>
            <OfferLine />
          </Suspense>
        </p>
      </section>

      <Suspense
        fallback={
          <div className="mt-16 grid gap-x-12 md:grid-cols-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="my-4 h-16 rounded-2xl bg-faint" />
            ))}
          </div>
        }
      >
        <HomeSections />
      </Suspense>
    </div>
  );
}
