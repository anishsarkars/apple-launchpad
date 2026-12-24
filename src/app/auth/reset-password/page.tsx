import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { isSupabaseConfigured } from "@/lib/config";

export const metadata: Metadata = { title: "Reset password" };

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-ink-cool">Loading…</div>
      }
    >
      <ResetPasswordForm useSupabase={isSupabaseConfigured()} />
    </Suspense>
  );
}
