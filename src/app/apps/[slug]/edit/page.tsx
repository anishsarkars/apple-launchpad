import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { canUserEditApp, getAppBySlug, getCategories } from "@/lib/db";
import { AppSubmissionWizard } from "@/components/submissions/app-submission-wizard";

export const metadata: Metadata = {
  title: "Edit Application",
};

async function EditAppLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=/apps/${slug}/edit`);

  const app = await getAppBySlug(slug, user);
  if (!app) notFound();
  if (!canUserEditApp(user, app)) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-ink-muted">
        You do not have permission to edit this application.
      </div>
    );
  }

  return (
    <AppSubmissionWizard
      categories={await getCategories()}
      mode="edit"
      existingApp={app}
    />
  );
}

export default function EditAppPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-7">
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-ink-soft">
          Edit Application Details
        </h1>
        <p className="mt-1 text-sm text-ink-cool">
          Update screenshots, description, links, or version details.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="h-64 rounded-3xl bg-shell" />
        }
      >
        <EditAppLoader params={params} />
      </Suspense>
    </div>
  );
}
