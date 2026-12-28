import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getCollectionBySlug, queryDirectory } from "@/lib/db";
import { CollectionDetailClient } from "@/components/collections/collection-detail-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const col = await getCollectionBySlug(slug);
  if (!col) return { title: "Collection Not Found" };
  return {
    title: col.title,
    description: col.description || `${col.title}: a collection on Launchpad.`,
  };
}

async function CollectionDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const user = await getCurrentUser();
  const collection = await getCollectionBySlug(slug, user);
  if (!collection) notFound();

  const canEdit = Boolean(
    user && (user.id === collection.userId || user.role === "admin")
  );
  const allApps = canEdit
    ? (await queryDirectory({ pageSize: 48, sort: "alphabetical", viewerId: user?.id })).items
    : [];

  return (
    <CollectionDetailClient
      initialCollection={collection}
      canEdit={canEdit}
      isAuthenticated={Boolean(user)}
      availableApps={allApps}
    />
  );
}

export default function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <Suspense
        fallback={
          <div className="h-56 rounded-md bg-faint" />
        }
      >
        <CollectionDetailLoader params={params} />
      </Suspense>
    </div>
  );
}
