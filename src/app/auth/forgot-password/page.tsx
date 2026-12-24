import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { isSupabaseConfigured } from "@/lib/config";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-ink-cool">Loading…</div>
      }
    >
      <ForgotPasswordForm useSupabase={isSupabaseConfigured()} />
    </Suspense>
  );
}
