import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAdminAllApps,
  getAdminOverview,
  getAdminReports,
  getAdminUsers,
  getCategories,
  getCollections,
  getHomepageConfig,
  getTags,
} from "@/lib/db";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

async function AdminLoader() {
  await io();
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/admin");
  if (user.role !== "admin") {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center space-y-3">
        <h2 className="text-lg font-semibold text-ink-soft">
          Administrator access required
        </h2>
        <p className="text-sm text-ink-muted">
          Your account (@{user.username}) does not have administrator permissions.
        </p>
        <Link
          href="/"
          className="inline-flex rounded-xl border border-line px-4 py-2 text-xs font-medium text-ink-soft"
        >
          Return to Discover
        </Link>
      </div>
    );
  }

  return (
    <AdminDashboardClient
      initialOverview={await getAdminOverview()}
      initialApps={await getAdminAllApps()}
      initialUsers={await getAdminUsers()}
      initialReports={await getAdminReports()}
      initialCategories={await getCategories()}
      initialTags={await getTags()}
      initialCollections={await getCollections(user.id)}
      initialHomepageConfig={await getHomepageConfig()}
    />
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-7">
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-ink-soft">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-ink-cool">
          Review submissions, moderate reports, manage taxonomy, and curate discovery sections.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 rounded-2xl bg-shell" />
        }
      >
        <AdminLoader />
      </Suspense>
    </div>
  );
}
