import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getCollections } from "@/lib/db";
import { CollectionsClient } from "@/components/collections/collections-client";

export const metadata: Metadata = {
  title: "Collections",
  description:
    "Hand-picked groups of Mac and iOS apps.",
};

async function CollectionsLoader() {
  await io();
  const user = await getCurrentUser();
  const collections = await getCollections(user?.id);

  return (
    <CollectionsClient
      initialCollections={collections}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function CollectionsPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-14 sm:px-6">
      <Suspense
        fallback={
          <div className="h-64 rounded-2xl bg-faint" />
        }
      >
        <CollectionsLoader />
      </Suspense>
    </div>
  );
}
