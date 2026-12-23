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
  const developers = getDevelopers();

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {developers.map((dev) => (
        <Link
          key={dev.id}
          href={`/developers/${dev.slug}`}
          className="group rounded-2xl border border-[#DDDDDD] bg-white p-6 transition-all hover:shadow-[0_6px_16px_rgba(0,0,0,0.08)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[16px] font-bold text-[#18181B] group-hover:text-[#18181B] transition-colors">
                {dev.name}
              </h2>
              {dev.isVerified && (
                <BadgeCheck className="h-4 w-4 text-[#18181B]" />
              )}
            </div>
            <span className="rounded-full bg-[#F7F7F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#18181B] tabular-nums">
              {dev.appCount ?? 0} apps
            </span>
          </div>
          {dev.description && (
            <p className="mt-2 line-clamp-2 text-[13.5px] text-[#6B7280]">
              {dev.description}
            </p>
          )}
          {dev.websiteUrl && (
            <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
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
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-[#18181B]">
          Developers & Studios
        </h1>
        <p className="mt-1.5 text-sm text-[#6B7280]">
          The independent makers and teams building native software for the Apple ecosystem.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 rounded-2xl bg-[#F7F7F7]" />
        }
      >
        <DevelopersList />
      </Suspense>
    </div>
  );
}
