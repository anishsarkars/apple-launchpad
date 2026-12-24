import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { ArrowUpRight, BadgeCheck, Globe } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getDeveloperBySlug } from "@/lib/db";
import { AppCard } from "@/components/ui/app-card";
import { DeveloperEditForm } from "@/components/developers/developer-edit-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const res = await getDeveloperBySlug(slug);
  if (!res) return { title: "Developer Not Found" };
  return {
    title: res.developer.name,
    description:
      res.developer.description ||
      `Applications by ${res.developer.name} on Launchpad.`,
  };
}

async function DeveloperLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const user = await getCurrentUser();
  const result = await getDeveloperBySlug(slug, user?.id);
  if (!result) notFound();

  const { developer, apps } = result;
  const canEdit = Boolean(
    user &&
      (user.role === "admin" ||
        (developer.ownerUserId === user.id && developer.isVerified))
  );

  return (
    <div className="space-y-10">
      <header className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-4xl font-semibold tracking-[-0.03em]">
                {developer.name}
              </h1>
              {developer.isVerified && (
                <BadgeCheck className="h-5 w-5 text-ink-soft" />
              )}
            </div>
            {developer.description && (
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-cool">
                {developer.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {developer.websiteUrl && (
              <a
                href={developer.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-bold bg-surface px-4 text-[13px] font-medium text-ink-soft hover:bg-hover"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Website</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
            {developer.twitterUrl && (
              <a
                href={developer.twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1 rounded-full border border-line-bold bg-surface px-4 text-[13px] font-medium text-ink-cool hover:border-ink-soft hover:text-ink-soft"
              >
                <span>X / Twitter</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
            {developer.githubUrl && (
              <a
                href={developer.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1 rounded-full border border-line-bold bg-surface px-4 text-[13px] font-medium text-ink-cool hover:border-ink-soft hover:text-ink-soft"
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        {canEdit && <DeveloperEditForm developer={developer} />}
      </header>

      <section>
        <h2 className="border-b border-line pb-3 text-2xl font-semibold tracking-[-0.025em]">
          Apps
        </h2>
        {apps.length === 0 ? (
          <div className="rounded-2xl bg-faint p-12 text-center text-sm text-ink-cool">
            No apps yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
            {apps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                isAuthenticated={Boolean(user)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function DeveloperDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-5xl px-5 py-14 sm:px-6">
      <Suspense
        fallback={
          <div className="h-56 rounded-2xl bg-faint" />
        }
      >
        <DeveloperLoader params={params} />
      </Suspense>
    </div>
  );
}
