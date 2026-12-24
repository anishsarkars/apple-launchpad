"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function ResetPasswordForm() {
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
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
      } else {
        router.push("/auth/login");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-line-bold bg-surface p-8 shadow-[0_6px_24px_rgba(0,0,0,0.08)]">
        <h1 className="text-2xl font-bold text-ink-soft">
          Choose a new password
        </h1>
        {!token ? (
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
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                New password (min 8 characters)
              </label>
              <input
                suppressHydrationWarning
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
              className="h-12 w-full rounded-xl bg-ink-soft text-on-ink hover:bg-ink-hover text-sm font-bold"
            >
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-ink-cool">Loading…</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
