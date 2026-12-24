import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";
import { isSupabaseConfigured } from "@/lib/config";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-ink-cool">Loading…</div>
      }
    >
      <RegisterForm useSupabase={isSupabaseConfigured()} />
    </Suspense>
  );
}
