import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { ArrowUpRight, BadgeCheck, Globe } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getDeveloperBySlug } from "@/lib/db";
import { AppCard } from "@/components/ui/app-card";
import { PlatformBadge } from "@/components/ui/platform-badge";
import { DeveloperEditForm } from "@/components/developers/developer-edit-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const res = getDeveloperBySlug(slug);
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
  const result = getDeveloperBySlug(slug, user?.id);
  if (!result) notFound();

  const { developer, apps } = result;
  const canEdit = Boolean(
    user &&
      (user.role === "admin" ||
        (developer.ownerUserId === user.id && developer.isVerified))
  );

  return (
    <div className="space-y-10">
      <header className="rounded-3xl border border-[#DDDDDD] bg-white p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.04)] space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#18181B] sm:text-3xl">
                {developer.name}
              </h1>
              {developer.isVerified && (
                <BadgeCheck className="h-5 w-5 text-[#18181B]" />
              )}
            </div>
            {developer.description && (
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#6B7280]">
                {developer.description}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {developer.platforms?.map((p) => (
                <PlatformBadge key={p} platform={p} />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {developer.websiteUrl && (
              <a
                href={developer.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#18181B] bg-white px-4 text-xs font-semibold text-[#18181B] hover:bg-[#F7F7F7]"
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
                className="inline-flex h-10 items-center gap-1 rounded-full border border-[#DDDDDD] bg-white px-4 text-xs font-semibold text-[#6B7280] hover:border-[#18181B] hover:text-[#18181B]"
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
                className="inline-flex h-10 items-center gap-1 rounded-full border border-[#DDDDDD] bg-white px-4 text-xs font-semibold text-[#6B7280] hover:border-[#18181B] hover:text-[#18181B]"
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        {canEdit && <DeveloperEditForm developer={developer} />}
      </header>

      <section className="space-y-5">
        <h2 className="text-xl font-bold text-[#18181B]">
          Published Applications ({apps.length})
        </h2>
        {apps.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DDDDDD] bg-[#F7F7F7] p-12 text-center text-sm text-[#6B7280]">
            No published applications listed yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="h-56 rounded-2xl bg-[#F7F7F7]" />
        }
      >
        <DeveloperLoader params={params} />
      </Suspense>
    </div>
  );
}
