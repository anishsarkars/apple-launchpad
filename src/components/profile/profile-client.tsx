"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Edit3, FolderHeart, Globe, Upload } from "lucide-react";
import type { AppSummary, Collection, PublicUser } from "@/lib/types";
import { AppCard } from "@/components/ui/app-card";
import { useToast } from "@/components/ui/toast-provider";

export function ProfileClient({
  user,
  isOwn,
  isAuthenticated,
  submittedApps,
  upvotedApps,
  savedApps,
  collections,
}: {
  user: PublicUser;
  isOwn: boolean;
  isAuthenticated: boolean;
  submittedApps: AppSummary[];
  upvotedApps: AppSummary[];
  savedApps: AppSummary[];
  collections: Collection[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [tab, setTab] = useState<
    "upvoted" | "saved" | "submitted" | "collections"
  >("upvoted");
  const [editing, setEditing] = useState(false);

  const [fullName, setFullName] = useState(user.fullName);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio);
  const [websiteUrl, setWebsiteUrl] = useState(user.websiteUrl || "");
  const [twitterHandle, setTwitterHandle] = useState(user.twitterHandle || "");
  const [githubHandle, setGithubHandle] = useState(user.githubHandle || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [saving, setSaving] = useState(false);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "avatars");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setAvatarUrl(data.url);
      showToast("Avatar uploaded.", "success");
    } else {
      showToast(data.error || "Upload failed.", "error");
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          username,
          bio,
          websiteUrl,
          twitterHandle,
          githubHandle,
          avatarUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not update profile.", "error");
        return;
      }
      setEditing(false);
      showToast("Profile updated.", "success");
      if (data.username !== user.username) {
        router.push(`/u/${data.username}`);
      } else {
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  const tabs = [
    { id: "upvoted" as const, label: `Upvoted (${upvotedApps.length})` },
    ...(isOwn
      ? [{ id: "saved" as const, label: `Saved (${savedApps.length})` }]
      : []),
    { id: "submitted" as const, label: `Submitted (${submittedApps.length})` },
    {
      id: "collections" as const,
      label: `Collections (${collections.length})`,
    },
  ];

  return (
    <div className="space-y-8">
      <header className="rounded-3xl border border-[#DDDDDD] bg-white p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user.fullName}
                className="h-16 w-16 rounded-full border border-[#DDDDDD] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#18181B] text-xl font-bold text-white uppercase">
                {user.fullName.slice(0, 1)}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
                {user.fullName}
              </h1>
              <p className="font-mono text-xs text-[#6B7280]">
                @{user.username}
              </p>
              {user.bio && (
                <p className="mt-2 max-w-xl text-sm text-[#6B7280]">
                  {user.bio}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-medium text-[#6B7280]">
                {user.websiteUrl && (
                  <a
                    href={user.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#18181B] hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Website
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
                {user.twitterHandle && (
                  <span>X: @{user.twitterHandle.replace(/^@/, "")}</span>
                )}
                {user.githubHandle && (
                  <span>GitHub: @{user.githubHandle.replace(/^@/, "")}</span>
                )}
              </div>
            </div>
          </div>

          {isOwn && (
            <div className="flex gap-2">
              <Link
                href="/submissions"
                className="inline-flex h-9 items-center rounded-full border border-[#DDDDDD] bg-[#F7F7F7] px-4 text-xs font-semibold text-[#18181B] hover:border-[#18181B]"
              >
                My Submissions
              </Link>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setEditing(!editing)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#18181B] bg-white px-4 text-xs font-semibold text-[#18181B] hover:bg-[#F7F7F7]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Profile
              </button>
            </div>
          )}
        </div>

        {editing && isOwn && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 border-t border-[#ECEEF2] pt-6 space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">
                  Full name
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">
                  Username
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  required
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1">
                Bio
              </label>
              <textarea
                suppressHydrationWarning
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-[#DDDDDD] bg-white p-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">
                  Website URL
                </label>
                <input
                  suppressHydrationWarning
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-10 w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">
                  X / Twitter handle
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  value={twitterHandle}
                  onChange={(e) => setTwitterHandle(e.target.value)}
                  placeholder="handle"
                  className="h-10 w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">
                  GitHub handle
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  value={githubHandle}
                  onChange={(e) => setGithubHandle(e.target.value)}
                  placeholder="handle"
                  className="h-10 w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#DDDDDD] bg-[#F7F7F7] px-4 py-2 text-xs font-semibold text-[#18181B]">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload profile photo</span>
                <input
                  suppressHydrationWarning
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>

              <div className="flex gap-2">
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-full border border-[#DDDDDD] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  suppressHydrationWarning
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#18181B] text-white hover:bg-[#27272A] px-5 py-2 text-xs font-bold"
                >
                  {saving ? "Saving..." : "Save profile"}
                </button>
              </div>
            </div>
          </form>
        )}
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#ECEEF2] pb-3">
        {tabs.map((t) => (
          <button
            suppressHydrationWarning
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? "bg-[#18181B] text-white"
                : "bg-[#F7F7F7] text-[#6B7280] hover:text-[#18181B]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "upvoted" && (
        <AppGridEmptyOrList
          apps={upvotedApps}
          isAuthenticated={isAuthenticated}
          empty="No upvoted apps yet."
        />
      )}
      {tab === "saved" && isOwn && (
        <AppGridEmptyOrList
          apps={savedApps}
          isAuthenticated={isAuthenticated}
          empty="No saved bookmarks yet."
        />
      )}
      {tab === "submitted" && (
        <AppGridEmptyOrList
          apps={submittedApps}
          isAuthenticated={isAuthenticated}
          empty="No published app submissions yet."
        />
      )}
      {tab === "collections" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collections.length === 0 ? (
            <p className="col-span-full rounded-2xl border border-dashed border-[#DDDDDD] bg-[#F7F7F7] p-10 text-center text-sm text-[#6B7280]">
              No collections yet.
            </p>
          ) : (
            collections.map((c) => (
              <Link
                key={c.id}
                href={`/collections/${c.slug}`}
                className="rounded-2xl border border-[#DDDDDD] bg-white p-5 hover:shadow-[0_6px_16px_rgba(0,0,0,0.08)]"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#18181B]">
                  <FolderHeart className="h-4 w-4" />
                  <span>{c.appCount} apps</span>
                </div>
                <h3 className="mt-2 text-[15.5px] font-bold text-[#18181B]">
                  {c.title}
                </h3>
                {c.description && (
                  <p className="mt-1 text-xs text-[#6B7280]">{c.description}</p>
                )}
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function AppGridEmptyOrList({
  apps,
  isAuthenticated,
  empty,
}: {
  apps: AppSummary[];
  isAuthenticated: boolean;
  empty: string;
}) {
  if (apps.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#DDDDDD] bg-[#F7F7F7] p-12 text-center text-sm text-[#6B7280]">
        {empty}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
      {apps.map((app) => (
        <AppCard key={app.id} app={app} isAuthenticated={isAuthenticated} />
      ))}
    </div>
  );
}
