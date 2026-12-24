"use client";

import Link from "next/link";
import { useState } from "react";
import { requestPasswordReset } from "@/lib/auth/client";

export function ForgotPasswordForm({
  useSupabase,
}: {
  useSupabase: boolean;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("");
    setLoading(true);
    try {
      const result = await requestPasswordReset(useSupabase, email);
      if (result.error) setError(result.error);
      else {
        setStatus(
          "If an account uses this email, we sent it a link to reset the password. Open the link in this browser."
        );
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-line-bold bg-surface p-8 shadow-[0_6px_24px_rgba(0,0,0,0.08)]">
        <h1 className="text-2xl font-bold text-ink-soft">
          Reset your password
        </h1>
        <p className="mt-1.5 text-sm text-ink-cool">
          Enter your email address to receive a password recovery link.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          {status && (
            <div className="rounded-xl border border-line-bold bg-shell px-3.5 py-2.5 text-xs text-ink-soft">
              {status}
            </div>
          )}

          <div>
            <label
              htmlFor="recover-email"
              className="block text-xs font-semibold text-ink-soft mb-1.5"
            >
              Email
            </label>
            <input
              suppressHydrationWarning
              id="recover-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm focus:border-ink-soft focus:outline-none"
            />
          </div>

          <button
            suppressHydrationWarning
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-ink-soft text-sm font-bold text-on-ink disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send recovery link"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-cool">
          <Link href="/auth/login" className="font-semibold text-ink-soft underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
