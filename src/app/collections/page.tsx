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
    <div className="mx-auto max-w-[1320px] px-3 pb-10 pt-14 sm:px-5">
      <Suspense
        fallback={
          <div className="h-64 rounded-md bg-faint" />
        }
      >
        <CollectionsLoader />
      </Suspense>
    </div>
  );
}
