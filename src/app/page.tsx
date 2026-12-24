import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, FolderHeart } from "lucide-react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getHomeDiscoveryData,
  getHomepageConfig,
  getSidebarCounts,
} from "@/lib/db";
import { AppCard } from "@/components/ui/app-card";
import type { AppSummary } from "@/lib/types";

function DiscoverySection({
  title,
  countText,
  viewAllHref,
  apps,
  isAuthenticated,
  showRank = false,
  first = false,
}: {
  title: string;
  countText?: string;
  viewAllHref: string;
  apps: AppSummary[];
  isAuthenticated: boolean;
  showRank?: boolean;
  first?: boolean;
}) {
  if (apps.length === 0) return null;

  return (
    <section className={first ? "pt-2 pb-12" : "border-t border-line py-12"}>
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
          {title}
        </h2>
        <div className="flex items-center gap-3 text-[13px] text-ink-muted">
          {countText && <span className="tabular-nums">{countText}</span>}
          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-ink transition-colors"
          >
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-7 gap-y-10 md:grid-cols-2">
        {apps.map((app, index) => (
          <AppCard
            key={app.id}
            app={app}
            isAuthenticated={isAuthenticated}
            rank={showRank ? index + 1 : undefined}
          />
        ))}
      </div>
    </section>
  );
}

async function HomeDiscoveryContent() {
  await io();
  const user = await getCurrentUser();
  const data = await getHomeDiscoveryData(user?.id);
  const config = await getHomepageConfig();
  const counts = await getSidebarCounts();
  const isAuth = Boolean(user);

  return (
    <>
      {config.showFeatured && (
        <DiscoverySection
          first
          title="Featured Apple apps"
          countText={`${counts.totalApps} apps`}
          viewAllHref="/directory?sort=popular"
          apps={data.featured}
          isAuthenticated={isAuth}
        />
      )}

      {config.showTrending && (
        <DiscoverySection
          title="Trending this week"
          viewAllHref="/directory?sort=trending"
          apps={data.trendingThisWeek}
          isAuthenticated={isAuth}
          showRank
        />
      )}

      {config.showPopularMac && (
        <DiscoverySection
          title="Popular on macOS"
          viewAllHref="/directory?platform=macos&sort=popular"
          apps={data.popularMac}
          isAuthenticated={isAuth}
        />
      )}

      {config.showPopularMobile && (
        <DiscoverySection
          title="Popular on iPhone & iPad"
          viewAllHref="/directory?platform=mobile&sort=popular"
          apps={data.popularMobile}
          isAuthenticated={isAuth}
        />
      )}

      {config.showRecentlyAdded && (
        <DiscoverySection
          title="Recently added"
          viewAllHref="/directory?sort=recent"
          apps={data.recentlyAdded}
          isAuthenticated={isAuth}
        />
      )}

      {config.showHiddenGems && (
        <DiscoverySection
          title="Hidden gems"
          viewAllHref="/directory"
          apps={data.hiddenGems}
          isAuthenticated={isAuth}
        />
      )}

      {config.showCollections && data.curatedCollections.length > 0 && (
        <section className="border-t border-line py-12">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
              Curated collections
            </h2>
            <Link
              href="/collections"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-muted hover:text-ink"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.curatedCollections.map((col) => (
              <Link
                key={col.id}
                href={`/collections/${col.slug}`}
                className="group rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-hover"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <FolderHeart className="h-3.5 w-3.5 text-ink-muted" />
                    {col.appCount} apps
                  </span>
                  <span>@{col.owner.username}</span>
                </div>
                <h3 className="mt-2.5 text-[15px] font-semibold text-ink">
                  {col.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[13px] text-ink-muted">
                  {col.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-6 pt-2">
      <div className="h-6 w-44 rounded bg-subtle" />
      <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className="space-y-3">
            <div className="aspect-[16/10] rounded-2xl bg-subtle" />
            <div className="h-11 w-2/3 rounded-lg bg-subtle" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10 sm:px-10 lg:px-14 lg:py-12">
      {/* Bold Two-Tone Hero (matching reference) */}
      <section className="pb-12">
        <h1 className="max-w-3xl text-4xl font-bold tracking-[-0.04em] leading-[1.06] text-ink sm:text-[52px]">
          Try the best Apple apps{" "}
          <span className="text-ink-faint">on the Internet</span>
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-muted">
          Genuinely useful, thoughtfully built apps for Mac, iPhone, and iPad, shared by indie developers and makers from around the world.
        </p>
      </section>

      <Suspense fallback={<HomeSkeleton />}>
        <HomeDiscoveryContent />
      </Suspense>
    </div>
  );
}
