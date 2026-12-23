import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getCategories } from "@/lib/db";
import { AppSubmissionWizard } from "@/components/submissions/app-submission-wizard";

export const metadata: Metadata = {
  title: "Submit an App",
  description:
    "Submit a macOS, iPhone, or iPad application to the Launchpad discovery directory.",
};

async function SubmitLoader() {
  await io();
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="rounded-3xl border border-[#DDDDDD] bg-white p-10 text-center shadow-[0_6px_16px_rgba(0,0,0,0.06)] space-y-4">
        <h2 className="text-xl font-bold text-[#18181B]">
          Sign in to submit an application
        </h2>
        <p className="mx-auto max-w-md text-sm text-[#6B7280]">
          Create a free account or sign in so you can track review status and manage your listing.
        </p>
        <div className="flex justify-center gap-2.5 pt-2">
          <Link
            href="/auth/login?next=/submit"
            className="rounded-full bg-[#18181B] text-white hover:bg-[#27272A] px-6 py-2.5 text-xs font-bold"
          >
            Sign in
          </Link>
          <Link
            href="/auth/register?next=/submit"
            className="rounded-full border border-[#DDDDDD] bg-white px-6 py-2.5 text-xs font-semibold text-[#18181B]"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  const categories = getCategories();
  return <AppSubmissionWizard categories={categories} mode="create" />;
}

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-7">
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-[#18181B]">
          Submit an App
        </h1>
        <p className="mt-1.5 text-sm text-[#6B7280]">
          Share an exceptional Mac, iPhone, or iPad application with the community. Every submission is reviewed before publishing.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 rounded-3xl bg-[#F7F7F7]" />
        }
      >
        <SubmitLoader />
      </Suspense>
    </div>
  );
}
