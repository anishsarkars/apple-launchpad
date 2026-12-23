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

  const app = getAppBySlug(slug, user);
  if (!app) notFound();
  if (!canUserEditApp(user, app)) {
    return (
      <div className="rounded-2xl border border-[#e8e8e3] bg-white p-8 text-center text-sm text-[#6e6e73]">
        You do not have permission to edit this application.
      </div>
    );
  }

  return (
    <AppSubmissionWizard
      categories={getCategories()}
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
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-[#18181B]">
          Edit Application Details
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Update screenshots, description, links, or version details.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="h-64 rounded-3xl bg-[#F7F7F7]" />
        }
      >
        <EditAppLoader params={params} />
      </Suspense>
    </div>
  );
}
