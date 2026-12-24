import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import {
  ArrowUpRight,
  BadgeCheck,
  Edit3,
  Globe,
  Info,
  Megaphone,
  Sparkles,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { isBillingConfigured } from "@/lib/billing/dodo";
import {
  canPromoteApp,
  canUserEditApp,
  getAppBySlug,
  getCollections,
  getCommentsForApp,
  getRelatedApps,
} from "@/lib/db";
import {
  formatRelativeDate,
  getExternalDomain,
  getSiteUrl,
  PRICING_LABELS,
} from "@/lib/utils";
import { PlatformBadge } from "@/components/ui/platform-badge";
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
    return { title: "Application Not Found" };
  }
  return {
    title: app.name,
    description: app.tagline,
    openGraph: {
      title: `${app.name} — Launchpad`,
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
  const canPromote =
    user !== null && isBillingConfigured() && canPromoteApp(user, app);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.tagline,
    applicationCategory: app.category.name,
    operatingSystem: app.platforms.join(", "),
    url: `${getSiteUrl()}/apps/${app.slug}`,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* Breadcrumb & Edit */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-cool">
        <div className="flex items-center gap-1.5">
          <Link href="/directory" className="hover:text-ink-soft hover:underline">
            Directory
          </Link>
          <span>/</span>
          <Link
            href={`/directory?category=${app.category.slug}`}
            className="hover:text-ink-soft hover:underline"
          >
            {app.category.name}
          </Link>
          <span>/</span>
          <span className="text-ink-soft font-semibold">{app.name}</span>
        </div>

        <div className="flex gap-2">
        {canPromote && (
          <Link
            href={`/apps/${app.slug}/promote`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line-bold bg-surface px-3.5 py-1.5 font-semibold text-ink-soft hover:border-ink-soft"
          >
            <Megaphone className="h-3.5 w-3.5" />
            Promote
          </Link>
        )}
        {canEdit && (
          <Link
            href={`/apps/${app.slug}/edit`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line-bold bg-surface px-3.5 py-1.5 font-semibold text-ink-soft hover:border-ink-soft"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit app details
          </Link>
        )}
        </div>
      </div>

      {app.status !== "approved" && (
        <div className="mb-5 rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          This listing is currently <strong>{app.status}</strong> and is only visible to you and platform administrators.
        </div>
      )}

      {app.isDemo && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-line-soft bg-shell px-4 py-2.5 text-xs text-ink-cool">
          <Info className="h-4 w-4 text-ink-cool shrink-0" />
          <span>
            <strong className="text-ink-soft">Demo directory entry:</strong> Seeded to demonstrate Apple ecosystem discovery. Check the developer&rsquo;s official website or App Store for current pricing and release versions.
          </span>
        </div>
      )}

      {/* Airbnb-style Listing Title Header */}
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-4">
          <img
            src={app.iconUrl}
            alt={`${app.name} icon`}
            width={72}
            height={72}
            className="h-18 w-18 shrink-0 rounded-[18px] border border-line-soft bg-surface object-cover shadow-xs"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink-soft sm:text-3xl">
                {app.name}
              </h1>
              {app.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-3 py-1 text-xs font-semibold text-ink-soft">
                  <Sparkles className="h-3.5 w-3.5" />
                  Featured Pick
                </span>
              )}
            </div>
            <p className="mt-1 text-[15.5px] text-ink-cool">{app.tagline}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {app.platforms.map((platform) => (
                <PlatformBadge key={platform} platform={platform} />
              ))}
              <Link
                href={`/directory?category=${app.category.slug}`}
                className="rounded-full border border-line-bold bg-surface px-3 py-0.5 text-[11.5px] font-semibold text-ink-soft hover:border-ink-soft"
              >
                {app.category.name}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Media Gallery */}
      <MediaGallery
        appName={app.name}
        screenshots={app.screenshots}
        videoUrl={app.videoUrl}
        isDemo={app.isDemo}
      />

      {/* Interactions Strip */}
      <div className="mt-6 border-b border-line-soft pb-6">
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
      </div>

      {/* Airbnb 2/3 Left Narrative + 1/3 Sticky Action Card */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {/* Developer "Hosted by" row */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line-soft pb-6">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-lg font-bold text-ink-soft">
                  Built by{" "}
                  <Link
                    href={`/developers/${app.developerFull.slug}`}
                    className="hover:underline"
                  >
                    {app.developerFull.name}
                  </Link>
                </h2>
                {app.developerFull.isVerified && (
                  <BadgeCheck
                    className="h-5 w-5 text-ink-soft"
                    aria-label="Verified developer"
                  />
                )}
              </div>
              {app.developerFull.description && (
                <p className="mt-1 text-sm text-ink-cool">
                  {app.developerFull.description}
                </p>
              )}
            </div>
            <Link
              href={`/developers/${app.developerFull.slug}`}
              className="rounded-full border border-ink-soft px-4 py-2 text-xs font-semibold text-ink-soft hover:bg-hover"
            >
              View developer
            </Link>
          </div>

          {app.editorialNote && (
            <div className="rounded-2xl border border-line-soft bg-shell p-5 text-sm text-ink-soft">
              <span className="font-bold">Curator note:</span>{" "}
              {app.editorialNote}
            </div>
          )}

          {/* Description */}
          <section>
            <h2 className="text-lg font-bold text-ink-soft">
              About {app.name}
            </h2>
            <div className="mt-3 space-y-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">
              {app.description}
            </div>

            {app.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {app.tags.map((t) => (
                  <Link
                    key={t.id}
                    href={`/directory?tag=${t.slug}`}
                    className="rounded-full border border-line-bold bg-surface px-3.5 py-1 text-xs font-medium text-ink-soft hover:border-ink-soft"
                  >
                    #{t.name}
                  </Link>
                ))}
              </div>
            )}
          </section>

          <CommentSection
            appId={app.id}
            appSlug={app.slug}
            initialComments={comments}
            viewerId={user?.id ?? null}
            viewerRole={user?.role ?? null}
          />
        </div>

        {/* Sticky Action / Info Card */}
        <aside>
          <div className="sticky top-8 rounded-2xl border border-line-soft bg-surface p-6 space-y-5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xl font-bold text-ink-soft">
                  {PRICING_LABELS[app.pricingModel]}
                </span>
                <span className="text-xs font-medium text-ink-cool">
                  {app.isPriceVerified ? "Verified" : "Community-submitted"}
                </span>
              </div>
              {app.priceDisplay && (
                <p className="mt-1 text-xs text-ink-cool">{app.priceDisplay}</p>
              )}
            </div>

            <div className="space-y-2.5">
              <a
                href={app.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-soft text-on-ink hover:bg-ink-hover text-sm font-bold shadow-xs transition-transform active:scale-[0.99]"
              >
                <Globe className="h-4 w-4" />
                <span>Visit Official Website</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <p className="text-center text-[11px] text-ink-cool">
                Leaving Launchpad → {getExternalDomain(app.websiteUrl)}
              </p>

              {app.macAppStoreUrl && (
                <a
                  href={app.macAppStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-full items-center justify-between rounded-xl border border-ink-soft bg-surface px-4 text-xs font-semibold text-ink-soft hover:bg-hover"
                >
                  <span>Mac App Store</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {app.appStoreUrl && (
                <a
                  href={app.appStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-full items-center justify-between rounded-xl border border-ink-soft bg-surface px-4 text-xs font-semibold text-ink-soft hover:bg-hover"
                >
                  <span>Apple App Store</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <dl className="space-y-3 border-t border-line-soft pt-4 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-ink-cool">Version</dt>
                <dd className="font-mono font-medium text-ink-soft">
                  {app.version ? `v${app.version}` : "Check App Store"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-cool">Last verified</dt>
                <dd className="font-medium text-ink-soft">
                  {app.lastVerifiedAt
                    ? formatRelativeDate(app.lastVerifiedAt)
                    : "Unverified"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-cool">Listed</dt>
                <dd className="font-medium text-ink-soft">
                  {formatRelativeDate(app.publishedAt || app.createdAt)}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>

      {/* Related Applications */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-line-soft pt-10">
          <h2 className="mb-6 text-xl font-bold tracking-[-0.02em] text-ink-soft">
            Similar apps in {app.category.name}
          </h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
            {related.map((rel) => (
              <AppCard
                key={rel.id}
                app={rel}
                isAuthenticated={Boolean(user)}
              />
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
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-64 rounded-2xl bg-shell" />
        </div>
      }
    >
      <AppDetailLoader params={params} />
    </Suspense>
  );
}
