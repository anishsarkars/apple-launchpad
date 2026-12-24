"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast-provider";

const APPLE_ENABLED = process.env.NEXT_PUBLIC_APPLE_AUTH_ENABLED === "true";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      showToast("Welcome back to Launchpad.", "success");
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAppleSignIn() {
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "apple",
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(nextUrl)}`,
        },
      });
      if (oauthErr) setError(oauthErr.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Sign in with Apple is not configured."
      );
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-line-bold bg-surface p-8 shadow-[0_6px_24px_rgba(0,0,0,0.08)]">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink-soft">
          Log in or sign up
        </h1>
        <p className="mt-1.5 text-sm text-ink-cool">
          Upvote apps, build wishlists, and submit new software.
        </p>

        {APPLE_ENABLED && (
          <div className="mt-6">
            <button
              suppressHydrationWarning
              type="button"
              onClick={handleAppleSignIn}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-soft text-sm font-semibold text-on-ink hover:bg-black dark:hover:bg-white"
            >
              <span></span>
              <span>Continue with Apple</span>
            </button>
            <div className="my-5 flex items-center gap-3 text-xs text-ink-cool">
              <span className="h-px flex-1 bg-line-soft" />
              <span>or</span>
              <span className="h-px flex-1 bg-line-soft" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-ink-soft mb-1.5"
            >
              Email
            </label>
            <input
              suppressHydrationWarning
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm text-ink-soft focus:border-ink-soft focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-ink-soft"
              >
                Password
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-xs font-semibold text-ink-soft hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              suppressHydrationWarning
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm text-ink-soft focus:border-ink-soft focus:outline-none"
            />
          </div>

          <button
            suppressHydrationWarning
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-ink-soft text-on-ink hover:bg-ink-hover text-sm font-bold disabled:opacity-50 transition-transform active:scale-[0.99]"
          >
            {loading ? "Signing in..." : "Continue"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-cool">
          New to Launchpad?{" "}
          <Link
            href={`/auth/register?next=${encodeURIComponent(nextUrl)}`}
            className="font-semibold text-ink-soft underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-ink-cool">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}
