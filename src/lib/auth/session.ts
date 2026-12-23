import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { getSqliteDb } from "@/lib/db/sqlite";
import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  signSessionToken,
  verifySessionToken,
  hashPassword,
  verifyPassword,
} from "@/lib/auth/crypto";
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

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (profile && profile.status === "active") {
          return mapRowToProfile(profile);
        }
      }
    } catch {
      return null;
    }
  }

  await io();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM users WHERE id = ? AND status = 'active'")
    .get(payload.sub) as Record<string, unknown> | undefined;

  if (!row) return null;
  return mapRowToProfile(row);
}

export async function requireUser(): Promise<UserProfile> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin(): Promise<UserProfile> {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return user;
}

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

export function authenticateLocalCredentials(
  email: string,
  password: string
): { user: UserProfile } | { error: string } {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM users WHERE lower(email) = lower(?)")
    .get(email) as Record<string, unknown> | undefined;

  if (!row || !row.password_hash) {
    return { error: "Invalid email or password." };
  }
  if (row.status === "suspended") {
    return { error: "This account has been suspended." };
  }
  const ok = verifyPassword(password, String(row.password_hash));
  if (!ok) {
    return { error: "Invalid email or password." };
  }
  return { user: mapRowToProfile(row) };
}

export function registerLocalUser(input: {
  email: string;
  password: string;
  fullName: string;
  username: string;
}): { user: UserProfile } | { error: string } {
  const db = getSqliteDb();
  const existingEmail = db
    .prepare("SELECT id FROM users WHERE lower(email) = lower(?)")
    .get(input.email);
  if (existingEmail) {
    return { error: "An account with this email already exists." };
  }
  const existingUsername = db
    .prepare("SELECT id FROM users WHERE lower(username) = lower(?)")
    .get(input.username);
  if (existingUsername) {
    return { error: "That username is already taken." };
  }

  const id = `usr-${crypto.randomUUID()}`;
  const passwordHash = hashPassword(input.password);
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, email, password_hash, username, full_name, role, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'user', 'active', ?, ?)`
  ).run(
    id,
    input.email.toLowerCase(),
    passwordHash,
    input.username.toLowerCase(),
    input.fullName,
    now,
    now
  );

  const row = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return { user: mapRowToProfile(row) };
}
