import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { getDb } from "@/lib/db/client";
import { getAdminEmails, isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  signSessionToken,
  verifySessionToken,
  hashPassword,
  verifyPassword,
} from "@/lib/auth/crypto";
import { isUuid } from "@/lib/utils";
import type { UserProfile } from "@/lib/types";

export const SESSION_COOKIE_NAME = "launchpad_session";

function mapRowToProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    email: String(row.email),
    username: String(row.username),
    fullName: String(row.full_name),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    bio: String(row.bio ?? ""),
    websiteUrl: row.website_url ? String(row.website_url) : null,
    twitterHandle: row.twitter_handle ? String(row.twitter_handle) : null,
    githubHandle: row.github_handle ? String(row.github_handle) : null,
    role: row.role as UserProfile["role"],
    status: row.status as UserProfile["status"],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

async function getSignedInUserId(): Promise<string | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    await promoteConfiguredAdmin(data.user);
    return data.user.id;
  }
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return (token && verifySessionToken(token)?.sub) || null;
}

/** Gives the site owner admin rights through ADMIN_EMAILS. */
async function promoteConfiguredAdmin(user: {
  id: string;
  email?: string;
  email_confirmed_at?: string;
}) {
  if (!user.email || !user.email_confirmed_at) return;
  if (!getAdminEmails().includes(user.email.toLowerCase())) return;
  const db = await getDb();
  await db.run(
    "UPDATE profiles SET role = 'admin' WHERE id = ? AND role <> 'admin'",
    [user.id]
  );
}

/** Cached per request, because layouts and pages both ask for the user. */
export const getCurrentUser = cache(async (): Promise<UserProfile | null> => {
  await io();
  const userId = await getSignedInUserId();
  if (!userId || !isUuid(userId)) return null;
  const db = await getDb();
  const row = await db.get(
    "SELECT * FROM profiles WHERE id = ? AND status = 'active'",
    [userId]
  );
  return row ? mapRowToProfile(row) : null;
});

export async function setLocalSessionCookie(userId: string, role: string) {
  const token = signSessionToken(userId, role);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearLocalSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function authenticateLocalCredentials(
  email: string,
  password: string
): Promise<{ user: UserProfile } | { error: string }> {
  const db = await getDb();
  const row = await db.get(
    `SELECT p.*, u.encrypted_password
     FROM profiles p JOIN auth.users u ON u.id = p.id
     WHERE lower(u.email) = lower(?)`,
    [email]
  );
  if (
    !row?.encrypted_password ||
    !verifyPassword(password, String(row.encrypted_password))
  ) {
    return { error: "Invalid email or password." };
  }
  if (row.status === "suspended") {
    return { error: "This account has been suspended." };
  }
  return { user: mapRowToProfile(row) };
}

export async function registerLocalUser(input: {
  email: string;
  password: string;
  fullName: string;
  username: string;
}): Promise<{ user: UserProfile } | { error: string }> {
  const db = await getDb();
  if (
    await db.get("SELECT 1 FROM auth.users WHERE lower(email) = lower(?)", [
      input.email,
    ])
  ) {
    return { error: "An account with this email already exists." };
  }
  if (
    await db.get("SELECT 1 FROM profiles WHERE username = ?", [input.username])
  ) {
    return { error: "That username is already taken." };
  }

  // A database trigger creates the profile, as it does on Supabase.
  const created = await db.get<{ id: string }>(
    `INSERT INTO auth.users (email, encrypted_password, raw_user_meta_data)
     VALUES (?, ?, ?) RETURNING id`,
    [
      input.email,
      hashPassword(input.password),
      JSON.stringify({ username: input.username, full_name: input.fullName }),
    ]
  );
  const row = await db.get("SELECT * FROM profiles WHERE id = ?", [
    created!.id,
  ]);
  return { user: mapRowToProfile(row!) };
}
