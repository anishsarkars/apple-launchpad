"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { signUp } from "@/lib/auth/client";
import { safeNextPath } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

export function RegisterForm({ useSupabase }: { useSupabase: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = safeNextPath(searchParams.get("next"));
  const { showToast } = useToast();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const result = await signUp(
        useSupabase,
        { fullName, username, email, password },
        nextUrl
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.checkEmail) {
        setInfo(
          "Check your email and open the verification link to finish creating your account. Already registered with this email? Sign in instead."
        );
        return;
      }
      showToast("Welcome to Launchpad!", "success");
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-line-bold bg-surface p-8 shadow-[0_6px_24px_rgba(0,0,0,0.08)]">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink-soft">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-ink-cool">
          Join the community discovering Mac, iPhone, and iPad software.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-xl border border-line-bold bg-shell px-3.5 py-2.5 text-xs text-ink-soft">
              {info}
            </div>
          )}

          <div>
            <label
              htmlFor="reg-name"
              className="block text-xs font-semibold text-ink-soft mb-1.5"
            >
              Full name
            </label>
            <input
              suppressHydrationWarning
              id="reg-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Taylor Reed"
              className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm focus:border-ink-soft focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="reg-username"
              className="block text-xs font-semibold text-ink-soft mb-1.5"
            >
              Username
            </label>
            <input
              suppressHydrationWarning
              id="reg-username"
              type="text"
              required
              minLength={3}
              maxLength={24}
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
              }
              placeholder="taylorreed"
              className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm font-mono focus:border-ink-soft focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold text-ink-soft mb-1.5"
            >
              Email
            </label>
            <input
              suppressHydrationWarning
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm focus:border-ink-soft focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold text-ink-soft mb-1.5"
            >
              Password (minimum 8 characters)
            </label>
            <input
              suppressHydrationWarning
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm focus:border-ink-soft focus:outline-none"
            />
          </div>

          <button
            suppressHydrationWarning
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-ink-soft text-on-ink hover:bg-ink-hover text-sm font-bold disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-cool">
          Already have an account?{" "}
          <Link
            href={`/auth/login?next=${encodeURIComponent(nextUrl)}`}
            className="font-semibold text-ink-soft underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
