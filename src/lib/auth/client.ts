"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * Browser-side account actions. With Supabase the browser talks to Supabase
 * Auth directly, so its per-visitor rate limits apply; otherwise the calls go
 * to the local /api/auth routes.
 */

type Result = { error?: string };

async function post(path: string, body: unknown): Promise<Result> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return {};
  const data = await res.json().catch(() => ({}));
  return { error: data.error || "Something went wrong. Please try again." };
}

function callbackUrl(next: string): string {
  return `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signIn(
  useSupabase: boolean,
  input: { email: string; password: string }
): Promise<Result> {
  if (!useSupabase) return post("/api/auth/login", input);

  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signInWithPassword(input);
  if (error) return { error: error.message };

  // The site only returns active accounts.
  const res = await fetch("/api/auth/me");
  if (!res.ok) return { error: "Something went wrong. Please try again." };
  if (!(await res.json()).user) {
    await supabase.auth.signOut();
    return { error: "This account has been suspended." };
  }
  return {};
}

export async function signUp(
  useSupabase: boolean,
  input: { email: string; password: string; fullName: string; username: string },
  next: string
): Promise<Result & { checkEmail?: boolean }> {
  if (!useSupabase) return post("/api/auth/register", input);

  const { data, error } = await createSupabaseBrowserClient().auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { full_name: input.fullName, username: input.username },
      emailRedirectTo: callbackUrl(next),
    },
  });
  if (error) return { error: error.message };
  return { checkEmail: !data.session };
}

export async function signInWithApple(next: string): Promise<Result> {
  const { error } = await createSupabaseBrowserClient().auth.signInWithOAuth({
    provider: "apple",
    options: { redirectTo: callbackUrl(next) },
  });
  return { error: error?.message };
}

export async function requestPasswordReset(
  useSupabase: boolean,
  email: string
): Promise<Result> {
  if (!useSupabase) return post("/api/auth/recover", { email });
  const { error } =
    await createSupabaseBrowserClient().auth.resetPasswordForEmail(email, {
      redirectTo: callbackUrl("/auth/reset-password"),
    });
  return { error: error?.message };
}

/** Supabase signs the visitor in through the email link, so it needs no token. */
export async function setNewPassword(
  useSupabase: boolean,
  input: { token: string; password: string }
): Promise<Result> {
  if (!useSupabase) return post("/api/auth/reset", input);
  const { error } = await createSupabaseBrowserClient().auth.updateUser({
    password: input.password,
  });
  if (error?.name === "AuthSessionMissingError") {
    return { error: "This link has expired. Please request a new one." };
  }
  return { error: error?.message };
}
