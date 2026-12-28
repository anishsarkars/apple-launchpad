import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { BadgeCheck } from "lucide-react";
import { getDevelopers } from "@/lib/db";
import { getExternalDomain } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Developers",
  description:
    "The people and studios behind the apps on Launchpad.",
};

async function DevelopersList() {
  await io();
  const developers = await getDevelopers();

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {developers.map((dev) => (
        <Link
          key={dev.id}
          href={`/developers/${dev.slug}`}
          className="rounded-md bg-surface p-5 hover:bg-subtle"
        >
          <h2 className="flex items-center gap-1.5 text-[17px] font-semibold">
            {dev.name}
            {dev.isVerified && (
              <BadgeCheck className="h-4 w-4 text-accent-text" aria-label="Verified" />
            )}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            {dev.appCount ?? 0} {dev.appCount === 1 ? "app" : "apps"}
            {dev.websiteUrl && ` · ${getExternalDomain(dev.websiteUrl)}`}
          </p>
        </Link>
      ))}
    </div>
  );
}

export default function DevelopersPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <PageHeader title="Developers" />
      <Suspense
        fallback={
          <div className="h-64 rounded-md bg-faint" />
        }
      >
        <DevelopersList />
      </Suspense>
    </div>
  );
}
