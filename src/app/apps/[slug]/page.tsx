import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { BadgeCheck, Trophy } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import {
  canUserEditApp,
  getAppBySlug,
  getCollections,
  getCommentsForApp,
  getLaunchResult,
  getRelatedApps,
  getUpcomingLaunches,
} from "@/lib/db";
import {
  cn,
  formatRelativeDate,
  getExternalDomain,
  getPlatformNames,
  getSiteUrl,
  PRICING_LABELS,
} from "@/lib/utils";
import {
  formatLaunchDay,
  formatTimeLeft,
  formatWeek,
  getLaunchPhase,
} from "@/lib/launch";
import { NotifyButton } from "@/components/launches/notify-button";
import { AppCard } from "@/components/ui/app-card";
import { MediaGallery } from "@/components/apps/media-gallery";
import { AppInteractions } from "@/components/apps/app-interactions";
import { CommentSection } from "@/components/apps/comment-section";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app) {
    return { title: "App not found" };
  }
  return {
    title: app.name,
    description: app.tagline,
    openGraph: {
      title: `${app.name} on Launchpad`,
      description: app.tagline,
      url: `${getSiteUrl()}/apps/${app.slug}`,
    },
  };
}

async function AppDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const user = await getCurrentUser();
  const app = await getAppBySlug(slug, user);
  if (!app) notFound();

  const comments = await getCommentsForApp(app.id);
  const related = await getRelatedApps(app.id, app.category.id, user?.id);
  const userCollections = user
    ? await getCollections(user.id, { onlyMine: true })
    : [];
  const canEdit = user ? canUserEditApp(user, app) : false;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.tagline,
    applicationCategory: app.category.name,
    operatingSystem: getPlatformNames(app.platforms)
      .map((name) => (name === "Mac" ? "macOS" : name))
      .join(", "),
    url: `${getSiteUrl()}/apps/${app.slug}`,
  };

  const phase =
    app.status === "approved" && app.launchWeek
      ? getLaunchPhase(app.launchWeek)
      : null;
  const [upcoming] =
    phase === "upcoming"
      ? await getUpcomingLaunches(user?.id, { appId: app.id })
      : [];
  const result =
    phase === "live" || phase === "closed" ? await getLaunchResult(app.id) : null;

  const storeUrl = app.macAppStoreUrl || app.appStoreUrl;
  const facts: Array<[string, React.ReactNode]> = [
    ["Platform", getPlatformNames(app.platforms).join(", ")],
    ["Price", app.priceDisplay || PRICING_LABELS[app.pricingModel]],
    [
      "Category",
      <Link
        key="category"
        href={`/directory?category=${app.category.slug}`}
        className="text-accent-text hover:underline"
      >
        {app.category.name}
      </Link>,
    ],
    ...(app.version ? [["Version", app.version] as [string, string]] : []),
    ...(upcoming
      ? []
      : [
          ["Launched", formatRelativeDate(app.publishedAt || app.createdAt)] as [
            string,
            string,
          ],
        ]),
    [
      "Website",
      <a
        key="website"
        href={app.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="text-accent-text hover:underline"
      >
        {getExternalDomain(app.websiteUrl)}
      </a>,
    ],
  ];

  return (
    <div className="mx-auto max-w-5xl px-5 py-14 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {app.status !== "approved" && (
        <p className="mb-8 rounded-2xl bg-faint px-5 py-4 text-sm text-ink-muted">
          Only you and administrators can see this page. The app is not published
          yet.
        </p>
      )}

      {upcoming && (
        <p className="mb-8 rounded-2xl bg-faint px-5 py-4 text-[15px]">
          <span className="font-semibold">
            Launches {formatLaunchDay(upcoming.week)}.
          </span>{" "}
          <span className="text-ink-muted">Voting and comments open then.</span>
        </p>
      )}
      {result && app.launchWeek && (
        <Link
          href={phase === "live" ? "/launches" : `/launches/${app.launchWeek}`}
          className="mb-8 flex flex-wrap items-center gap-x-2 rounded-2xl bg-faint px-5 py-4 text-[15px] hover:bg-subtle"
        >
          {result.votes > 0 && result.rank <= 3 && (
            <Trophy className="h-4 w-4" strokeWidth={2} aria-hidden />
          )}
          <span className="font-semibold">
            {phase === "live"
              ? `#${result.rank} this week`
              : `#${result.rank} of ${result.total} in its launch week`}
          </span>
          <span className="text-ink-muted">
            {phase === "live"
              ? formatTimeLeft(app.launchWeek)
              : formatWeek(app.launchWeek)}
          </span>
        </Link>
      )}

      <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <img
          src={app.iconUrl}
          alt=""
          width={128}
          height={128}
          className="h-28 w-28 shrink-0 rounded-[26px] object-cover sm:h-32 sm:w-32 sm:rounded-[29px]"
        />
        <div className="min-w-0">
          <h1 className="text-4xl font-semibold tracking-[-0.03em]">{app.name}</h1>
          <p className="mt-1 text-[19px] text-ink-muted">{app.tagline}</p>
          <p className="mt-1 text-[15px]">
            <Link
              href={`/developers/${app.developerFull.slug}`}
              className="inline-flex items-center gap-1 text-accent-text hover:underline"
            >
              {app.developerFull.name}
              {app.developerFull.isVerified && (
                <BadgeCheck className="h-4 w-4" aria-label="Verified developer" />
              )}
            </Link>
          </p>
        </div>
      </header>

      <div className="mt-7 flex flex-wrap items-center gap-2">
        <a
          href={storeUrl || app.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "inline-flex h-10 items-center rounded-full px-6 text-[15px] font-medium",
            upcoming
              ? "bg-subtle hover:bg-skeleton"
              : "bg-accent text-on-accent hover:bg-accent-hover"
          )}
        >
          {storeUrl ? "Get on the App Store" : "Visit website"}
        </a>
        {upcoming ? (
          <NotifyButton
            appId={app.id}
            appSlug={app.slug}
            appName={app.name}
            initialFollowing={upcoming.isFollowing}
            isAuthenticated={Boolean(user)}
            size="lg"
          />
        ) : (
        <AppInteractions
          appId={app.id}
          appSlug={app.slug}
          appName={app.name}
          initialUpvoted={Boolean(app.hasUpvoted)}
          initialUpvoteCount={app.upvoteCount}
          initialBookmarked={Boolean(app.hasBookmarked)}
          isAuthenticated={Boolean(user)}
          userCollections={userCollections}
        />
        )}
        {canEdit && (
          <Link
            href={`/apps/${app.slug}/edit`}
            className="px-3 text-[15px] text-accent-text hover:underline"
          >
            Edit
          </Link>
        )}
      </div>

      <div className="mt-10">
        <MediaGallery
          appName={app.name}
          screenshots={app.screenshots}
          videoUrl={app.videoUrl}
          isDemo={app.isDemo}
        />
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-3">
        <div className="space-y-12 lg:col-span-2">
          <section>
            <div className="whitespace-pre-line text-[17px] leading-relaxed">
              {app.description}
            </div>
            {app.editorialNote && (
              <p className="mt-6 rounded-2xl bg-faint px-5 py-4 text-[15px]">
                <span className="font-semibold">Our take:</span> {app.editorialNote}
              </p>
            )}
            {app.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {app.tags.map((t) => (
                  <Link
                    key={t.id}
                    href={`/directory?tag=${t.slug}`}
                    className="rounded-full bg-faint px-3.5 py-1 text-[13px] text-ink-muted hover:bg-subtle"
                  >
                    {t.name}
                  </Link>
                ))}
              </div>
            )}
          </section>

          {!upcoming && (
          <CommentSection
            appId={app.id}
            appSlug={app.slug}
            initialComments={comments}
            viewerId={user?.id ?? null}
            viewerRole={user?.role ?? null}
            makerId={app.isDemo ? null : app.submittedBy}
          />
          )}
        </div>

        <aside>
          <dl className="text-[15px]">
            {facts.map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-b border-line py-3 first:pt-0"
              >
                <dt className="text-ink-muted">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="border-b border-line pb-3 text-2xl font-semibold tracking-[-0.025em]">
            More in {app.category.name}
          </h2>
          <div className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
            {related.map((rel) => (
              <AppCard key={rel.id} app={rel} isAuthenticated={Boolean(user)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function AppDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-5 py-14 sm:px-6">
          <div className="h-64 rounded-2xl bg-faint" />
        </div>
      }
    >
      <AppDetailLoader params={params} />
    </Suspense>
  );
}
