import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getPublicProfile } from "@/lib/db";
import { ProfileClient } from "@/components/profile/profile-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  await io();
  const { username } = await params;
  const profile = await getPublicProfile(username);
  if (!profile) return { title: "User Not Found" };
  return {
    title: `${profile.user.fullName} (@${profile.user.username})`,
    description: profile.user.bio || `Profile of @${profile.user.username} on Launchpad.`,
  };
}

async function ProfileLoader({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  await io();
  const { username } = await params;
  const viewer = await getCurrentUser();
  const data = await getPublicProfile(username, viewer);
  if (!data) notFound();

  return (
    <ProfileClient
      user={data.user}
      isOwn={data.isOwn}
      isAuthenticated={Boolean(viewer)}
      submittedApps={data.submittedApps}
      upvotedApps={data.upvotedApps}
      savedApps={data.savedApps}
      collections={data.collections}
    />
  );
}

export default function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <Suspense
        fallback={
          <div className="h-56 rounded-md bg-faint" />
        }
      >
        <ProfileLoader params={params} />
      </Suspense>
    </div>
  );
}
