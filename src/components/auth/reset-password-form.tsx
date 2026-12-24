"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { setNewPassword } from "@/lib/auth/client";
import { useToast } from "@/components/ui/toast-provider";

export function ResetPasswordForm({ useSupabase }: { useSupabase: boolean }) {
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await setNewPassword(useSupabase, { token, password });
      if (result.error) {
        setError(result.error);
        return;
      }
      showToast("Password updated.", "success");
      // Supabase keeps the visitor signed in after the change.
      router.push(useSupabase ? "/" : "/auth/login");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-5 py-20">
      <div>
        <h1 className="text-2xl font-semibold text-ink-soft">
          Choose a new password
        </h1>
        {!useSupabase && !token ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">
            Missing recovery token. Request a new link on{" "}
            <Link href="/auth/forgot-password" className="underline">
              forgot password
            </Link>
            .
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}
            <div>
              <label
                htmlFor="new-password"
                className="block text-[13px] font-medium text-ink-soft mb-1.5"
              >
                New password (min 8 characters)
              </label>
              <input
                suppressHydrationWarning
                id="new-password"
                autoComplete="new-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
              />
            </div>
            <button
              suppressHydrationWarning
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-full bg-accent text-on-accent hover:bg-accent-hover text-sm font-semibold"
            >
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
