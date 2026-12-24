import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { isSupabaseConfigured } from "@/lib/config";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-ink-cool">Loading…</div>
      }
    >
      <LoginForm useSupabase={isSupabaseConfigured()} />
    </Suspense>
  );
}
