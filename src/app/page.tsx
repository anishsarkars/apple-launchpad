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
    <section className={first ? "pt-2 pb-12" : "border-t border-[#EBEBEB] py-12"}>
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[#111111]">
          {title}
        </h2>
        <div className="flex items-center gap-3 text-[13px] text-[#71717A]">
          {countText && <span className="tabular-nums">{countText}</span>}
          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-1 font-medium text-[#71717A] hover:text-[#111111] transition-colors"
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
  const data = getHomeDiscoveryData(user?.id);
  const config = getHomepageConfig();
  const counts = getSidebarCounts();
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
        <section className="border-t border-[#EBEBEB] py-12">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[#111111]">
              Curated collections
            </h2>
            <Link
              href="/collections"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#71717A] hover:text-[#111111]"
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
                className="group rounded-2xl border border-[#EBEBEB] bg-white p-5 transition-colors hover:border-[#D4D4D8]"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#71717A]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#111111]">
                    <FolderHeart className="h-3.5 w-3.5 text-[#71717A]" />
                    {col.appCount} apps
                  </span>
                  <span>@{col.owner.username}</span>
                </div>
                <h3 className="mt-2.5 text-[15px] font-semibold text-[#111111]">
                  {col.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[13px] text-[#71717A]">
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
      <div className="h-6 w-44 rounded bg-[#F4F4F5]" />
      <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className="space-y-3">
            <div className="aspect-[16/10] rounded-2xl bg-[#F4F4F5]" />
            <div className="h-11 w-2/3 rounded-lg bg-[#F4F4F5]" />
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
        <h1 className="max-w-3xl text-4xl font-bold tracking-[-0.04em] leading-[1.06] text-[#111111] sm:text-[52px]">
          Try the best Apple apps{" "}
          <span className="text-[#A1A1AA]">on the Internet</span>
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#71717A]">
          Genuinely useful, thoughtfully built apps for Mac, iPhone, and iPad, shared by indie developers and makers from around the world.
        </p>
      </section>

      <Suspense fallback={<HomeSkeleton />}>
        <HomeDiscoveryContent />
      </Suspense>
    </div>
  );
}
