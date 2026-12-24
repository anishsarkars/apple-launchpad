import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { BadgeCheck, Globe } from "lucide-react";
import { getDevelopers } from "@/lib/db";
import { getExternalDomain } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Developers",
  description:
    "Independent studios and makers crafting software for macOS, iPhone, and iPad.",
};

async function DevelopersList() {
  await io();
  const developers = await getDevelopers();

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {developers.map((dev) => (
        <Link
          key={dev.id}
          href={`/developers/${dev.slug}`}
          className="group rounded-2xl border border-line-bold bg-surface p-6 transition-all hover:shadow-[0_6px_16px_rgba(0,0,0,0.08)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[16px] font-bold text-ink-soft group-hover:text-ink-soft transition-colors">
                {dev.name}
              </h2>
              {dev.isVerified && (
                <BadgeCheck className="h-4 w-4 text-ink-soft" />
              )}
            </div>
            <span className="rounded-full bg-shell px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft tabular-nums">
              {dev.appCount ?? 0} apps
            </span>
          </div>
          {dev.description && (
            <p className="mt-2 line-clamp-2 text-[13.5px] text-ink-cool">
              {dev.description}
            </p>
          )}
          {dev.websiteUrl && (
            <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-ink-cool">
              <Globe className="h-3.5 w-3.5" />
              <span>{getExternalDomain(dev.websiteUrl)}</span>
            </div>
          )}
        </Link>
      ))}
    </div>
  );
}

export default function DevelopersPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-ink-soft">
          Developers & Studios
        </h1>
        <p className="mt-1.5 text-sm text-ink-cool">
          The independent makers and teams building native software for the Apple ecosystem.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 rounded-2xl bg-shell" />
        }
      >
        <DevelopersList />
      </Suspense>
    </div>
  );
}
