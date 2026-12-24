"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ExternalLink,
  Gem,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  AppSummary,
  Category,
  Collection,
  ReportRecord,
  Tag,
  UserProfile,
} from "@/lib/types";
import type { HomepageSectionsConfig } from "@/lib/db";
import {
  getBookableWeeks,
  getCurrentWeek,
  getLaunchPhase,
  getPlannedWeek,
} from "@/lib/launch";
import { WeekSelect } from "@/components/launches/week-select";
import { formatRelativeDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

type AdminTab =
  | "overview"
  | "apps"
  | "users"
  | "moderation"
  | "taxonomy"
  | "homepage";

export function AdminDashboardClient({
  initialOverview,
  initialApps,
  initialUsers,
  initialReports,
  initialCategories,
  initialTags,
  initialCollections,
  initialHomepageConfig,
}: {
  initialOverview: {
    totalPublishedApps: number;
    totalUsers: number;
    pendingSubmissions: number;
    totalVotes: number;
    totalComments: number;
    openReports: number;
    listingsSold: number;
    listingRevenue: number;
    recentApps: AppSummary[];
  };
  initialApps: AppSummary[];
  initialUsers: UserProfile[];
  initialReports: ReportRecord[];
  initialCategories: Category[];
  initialTags: Tag[];
  initialCollections: Collection[];
  initialHomepageConfig: HomepageSectionsConfig;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>("overview");

  const [apps, setApps] = useState(initialApps);
  const [users, setUsers] = useState(initialUsers);
  const [reports, setReports] = useState(initialReports);
  const [categories, setCategories] = useState(initialCategories);
  const [tags, setTags] = useState(initialTags);
  const [collections, setCollections] = useState(initialCollections);
  const [homepageConfig, setHomepageConfig] = useState(initialHomepageConfig);

  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  async function refreshAll() {
    router.refresh();
  }

  async function handleReviewApp(
    appId: string,
    action: "approve" | "reject" | "unpublish"
  ) {
    const res = await fetch("/api/admin/apps", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appId,
        action,
        reviewerNotes: reviewNotes[appId] || "",
      }),
    });
    if (res.ok) {
      const nextStatus =
        action === "approve"
          ? "approved"
          : action === "reject"
            ? "rejected"
            : "unpublished";
      setApps((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: nextStatus } : a))
      );
      showToast(`Application ${nextStatus}.`, "success");
      refreshAll();
    } else {
      showToast("Action failed.", "error");
    }
  }

  async function handleFeatureToggle(app: AppSummary) {
    const next = !app.isFeatured;
    const editorialNote = next
      ? window.prompt("Optional curator editorial note:", "") ?? ""
      : "";
    const res = await fetch("/api/admin/apps", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appId: app.id,
        action: "feature",
        featured: next,
        editorialNote,
      }),
    });
    if (res.ok) {
      setApps((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, isFeatured: next } : a))
      );
      showToast(next ? "App featured." : "Removed from featured.", "success");
    }
  }

  async function handleHiddenGemToggle(app: AppSummary) {
    const next = !app.isHiddenGem;
    const res = await fetch("/api/admin/apps", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appId: app.id,
        action: "hidden_gem",
        isHiddenGem: next,
      }),
    });
    if (res.ok) {
      setApps((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, isHiddenGem: next } : a))
      );
      showToast(next ? "Marked as Hidden Gem." : "Removed Hidden Gem flag.", "success");
    }
  }

  async function handleVerifyMetadata(app: AppSummary) {
    const res = await fetch("/api/admin/apps", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appId: app.id,
        action: "verify_metadata",
        isPriceVerified: true,
      }),
    });
    if (res.ok) {
      setApps((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, isPriceVerified: true } : a))
      );
      showToast("Metadata marked verified.", "success");
    }
  }

  async function handleDeleteApp(app: AppSummary) {
    if (!confirm(`Permanently delete ${app.name}?`)) return;
    const res = await fetch(`/api/admin/apps?appId=${app.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== app.id));
      showToast("Application deleted.", "success");
    }
  }

  async function handleUserUpdate(
    userId: string,
    patch: { role?: UserProfile["role"]; status?: UserProfile["status"] }
  ) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not update user.", "error");
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...patch } : u))
    );
    showToast("User updated.", "success");
  }

  async function handleResolveReport(
    reportId: string,
    status: "resolved" | "dismissed",
    removeTarget: boolean
  ) {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportId,
        status,
        removeTarget,
        resolutionNote: removeTarget
          ? "Reported content removed by administrator."
          : "Reviewed by administrator.",
      }),
    });
    if (res.ok) {
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status } : r))
      );
      showToast(
        removeTarget
          ? "Report resolved and target content removed."
          : `Report marked ${status}.`,
        "success"
      );
      refreshAll();
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch("/api/admin/taxonomy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "category",
        name: newCatName,
        description: newCatDesc,
      }),
    });
    const created = await res.json();
    if (!res.ok) {
      showToast(created.error || "Could not create category.", "error");
      return;
    }
    setCategories((prev) => [
      ...prev,
      {
        id: created.id,
        slug: created.slug,
        name: newCatName.trim(),
        description: newCatDesc.trim(),
        sortOrder: prev.length + 1,
        appCount: 0,
      },
    ]);
    setNewCatName("");
    setNewCatDesc("");
    showToast("Category created.", "success");
  }

  async function handleDeleteCategory(id: string) {
    const res = await fetch(`/api/admin/taxonomy?kind=category&id=${id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Cannot delete category.", "error");
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    showToast("Category deleted.", "success");
  }

  async function handleCreateTag(e: React.FormEvent) {
    e.preventDefault();
    if (!newTagName.trim()) return;
    const res = await fetch("/api/admin/taxonomy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "tag", name: newTagName }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not add tag.", "error");
      return;
    }
    setTags((prev) => [
      ...prev,
      { id: data.id, slug: data.slug, name: newTagName.trim() },
    ]);
    setNewTagName("");
    showToast("Tag added.", "success");
  }

  async function handleDeleteTag(id: string) {
    const res = await fetch(`/api/admin/taxonomy?kind=tag&id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setTags((prev) => prev.filter((t) => t.id !== id));
      showToast("Tag deleted.", "success");
    }
  }

  async function handleSaveHomepageConfig(next: HomepageSectionsConfig) {
    setHomepageConfig(next);
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ homepageConfig: next }),
    });
    if (res.ok) showToast("Homepage sections updated.", "success");
  }

  async function handleToggleCuratedCollection(col: Collection) {
    const next = !col.isCurated;
    const res = await fetch(`/api/collections/${col.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isCurated: next }),
    });
    if (res.ok) {
      setCollections((prev) =>
        prev.map((c) => (c.id === col.id ? { ...c, isCurated: next } : c))
      );
      showToast("Collection curation updated.", "success");
    }
  }

  async function handleRemoveDemoData() {
    if (
      !confirm(
        "Remove all seeded demo apps, demo collections, and demo developer entries? Real user submissions remain untouched."
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove_demo_data" }),
    });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => !a.isDemo));
      setCollections((prev) => prev.filter((c) => !c.isDemo));
      showToast("Seeded demo data removed.", "success");
      refreshAll();
    }
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: "overview", label: "Overview" },
    {
      id: "apps",
      label: `Apps (${apps.filter((a) => a.status === "pending").length} pending)`,
    },
    { id: "users", label: `Users (${users.length})` },
    {
      id: "moderation",
      label: `Moderation (${reports.filter((r) => r.status === "open").length})`,
    },
    { id: "taxonomy", label: "Categories & Tags" },
    { id: "homepage", label: "Homepage & Demo" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-line-soft pb-3">
        {tabs.map((t) => (
          <button
            suppressHydrationWarning
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
              tab === t.id
                ? "bg-accent text-on-accent"
                : "bg-faint text-ink-cool hover:text-ink-soft"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Listings sold", value: initialOverview.listingsSold },
              { label: "Listing sales", value: `$${initialOverview.listingRevenue}` },
              { label: "Published apps", value: initialOverview.totalPublishedApps },
              { label: "Users", value: initialOverview.totalUsers },
              { label: "In review", value: initialOverview.pendingSubmissions },
              { label: "Votes", value: initialOverview.totalVotes },
              { label: "Comments", value: initialOverview.totalComments },
              { label: "Open reports", value: initialOverview.openReports },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-faint p-5"
              >
                <p className="text-[13px] text-ink-muted">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-semibold text-ink-soft tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-line-bold bg-surface p-5 space-y-3">
            <h2 className="text-sm font-semibold text-ink-soft">
              Recent App Activity
            </h2>
            <div className="divide-y divide-line-soft">
              {initialOverview.recentApps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={app.iconUrl}
                      alt={app.name}
                      className="h-9 w-9 rounded-xl border border-line-soft"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-soft truncate">
                        {app.name}
                      </p>
                      <p className="text-ink-cool">
                        {app.category.name} · {formatRelativeDate(app.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-line-bold bg-faint px-3 py-0.5 capitalize font-medium text-ink-soft">
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "apps" && (
        <div className="space-y-3">
          {apps.map((app) => (
            <div
              key={app.id}
              className="rounded-2xl border border-line-bold bg-surface p-5 space-y-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <img
                    src={app.iconUrl}
                    alt={app.name}
                    className="h-11 w-11 rounded-xl border border-line-soft"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/apps/${app.slug}`}
                        className="text-sm font-semibold text-ink-soft hover:text-ink-soft"
                      >
                        {app.name}
                      </Link>
                      <span className="rounded-full border border-line-bold bg-faint px-2.5 py-0.5 text-[11px] font-semibold capitalize">
                        {app.status}
                      </span>
                      {app.isFeatured && (
                        <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[10.5px] font-semibold text-ink-soft">
                          Featured
                        </span>
                      )}
                      {app.isHiddenGem && (
                        <span className="rounded-full bg-faint px-2.5 py-0.5 text-[10.5px] font-semibold text-ink-soft">
                          Hidden Gem
                        </span>
                      )}
                      {app.isDemo && (
                        <span className="rounded-full border border-line-soft px-2 py-0.5 text-[10.5px] text-ink-cool">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-cool">{app.tagline}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(!app.launchWeek || getLaunchPhase(app.launchWeek) === "upcoming") &&
                    (!app.publishedAt || new Date(app.publishedAt) > new Date()) && (
                      <WeekSelect
                        key={getPlannedWeek(app.launchWeek)}
                        appId={app.id}
                        appName={app.name}
                        value={getPlannedWeek(app.launchWeek)}
                        weeks={[
                          ...(app.status === "approved" ? [getCurrentWeek()] : []),
                          ...getBookableWeeks(),
                        ]}
                      />
                    )}
                  {app.status !== "approved" && (
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => handleReviewApp(app.id, "approve")}
                      className="inline-flex items-center gap-1 rounded-full bg-accent text-on-accent hover:bg-accent-hover px-3.5 py-1.5 text-[13px] font-medium"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {app.status === "pending" && (
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => handleReviewApp(app.id, "reject")}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 dark:border-red-900 bg-surface px-3.5 py-1.5 text-[13px] font-medium text-red-600 dark:text-red-400"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                  {app.status === "approved" && (
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => handleReviewApp(app.id, "unpublish")}
                      className="rounded-full border border-line-bold bg-surface px-3 py-1.5 text-xs font-medium text-ink-cool"
                    >
                      Unpublish
                    </button>
                  )}
                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={() => handleFeatureToggle(app)}
                    className="inline-flex items-center gap-1 rounded-full border border-line-bold bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-soft"
                  >
                    <Sparkles className="h-3 w-3 text-ink-soft" />
                    {app.isFeatured ? "Unfeature" : "Feature"}
                  </button>
                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={() => handleHiddenGemToggle(app)}
                    className="inline-flex items-center gap-1 rounded-full border border-line-bold bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-soft"
                  >
                    <Gem className="h-3 w-3" />
                    {app.isHiddenGem ? "Remove Gem" : "Hidden Gem"}
                  </button>
                  {!app.isPriceVerified && (
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => handleVerifyMetadata(app)}
                      className="rounded-full border border-line-bold bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-soft"
                    >
                      Verify Info
                    </button>
                  )}
                  <Link
                    href={`/apps/${app.slug}/edit`}
                    className="inline-flex items-center gap-1 rounded-full border border-line-bold bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-soft"
                  >
                    Edit
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={() => handleDeleteApp(app)}
                    aria-label={`Delete ${app.name}`}
                    className="rounded-full border border-red-200 dark:border-red-900 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {app.status === "pending" && (
                <input
                  suppressHydrationWarning
                  type="text"
                  value={reviewNotes[app.id] || ""}
                  onChange={(e) =>
                    setReviewNotes((prev) => ({
                      ...prev,
                      [app.id]: e.target.value,
                    }))
                  }
                  placeholder="Optional reviewer note sent to submitter..."
                  className="h-9 w-full rounded-xl border border-line-bold bg-faint px-3.5 text-xs"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-line-bold bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line-soft bg-faint text-ink-cool">
              <tr>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/u/${u.username}`}
                      className="font-semibold text-ink-soft hover:text-ink-soft"
                    >
                      {u.fullName}
                    </Link>
                    <div className="text-[11px] text-ink-cool">@{u.username}</div>
                  </td>
                  <td className="px-4 py-3 text-ink-cool">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      suppressHydrationWarning
                      aria-label={`Role for ${u.username}`}
                      value={u.role}
                      onChange={(e) =>
                        handleUserUpdate(u.id, {
                          role: e.target.value as UserProfile["role"],
                        })
                      }
                      className="h-8 rounded-full border border-line-bold bg-surface px-3 text-xs"
                    >
                      <option value="user">user</option>
                      <option value="developer">developer</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      suppressHydrationWarning
                      aria-label={`Status for ${u.username}`}
                      value={u.status}
                      onChange={(e) =>
                        handleUserUpdate(u.id, {
                          status: e.target.value as UserProfile["status"],
                        })
                      }
                      className="h-8 rounded-full border border-line-bold bg-surface px-3 text-xs"
                    >
                      <option value="active">active</option>
                      <option value="suspended">suspended</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-ink-cool">
                    {formatRelativeDate(u.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "moderation" && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="rounded-2xl bg-faint p-12 text-center text-sm text-ink-cool">
              No content reports have been filed.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl border border-line-bold bg-surface p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <span className="font-semibold uppercase text-ink-soft">
                      {rep.targetType} report
                    </span>
                    <span className="rounded-full border border-line-bold bg-faint px-2.5 py-0.5 capitalize font-medium">
                      {rep.status}
                    </span>
                    <span className="text-ink-cool">
                      by @{rep.reporterUsername || "member"} ·{" "}
                      {formatRelativeDate(rep.createdAt)}
                    </span>
                  </div>

                  {rep.status === "open" && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() =>
                          handleResolveReport(rep.id, "resolved", true)
                        }
                        className="rounded-full bg-red-600 px-3.5 py-1.5 text-[13px] font-medium text-white"
                      >
                        Remove reported content
                      </button>
                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() =>
                          handleResolveReport(rep.id, "resolved", false)
                        }
                        className="rounded-full border border-line-bold bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-soft"
                      >
                        Mark resolved
                      </button>
                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() =>
                          handleResolveReport(rep.id, "dismissed", false)
                        }
                        className="rounded-full border border-line-bold bg-surface px-3.5 py-1.5 text-xs text-ink-cool"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-[13px] font-medium text-ink-soft">
                  Reason: {rep.reason}
                </p>
                {rep.details && (
                  <p className="text-xs text-ink-cool">{rep.details}</p>
                )}
                {rep.targetAppName && (
                  <p className="text-xs text-ink-cool">
                    App:{" "}
                    <Link
                      href={`/apps/${rep.targetAppSlug}`}
                      className="text-ink-soft font-semibold underline"
                    >
                      {rep.targetAppName}
                    </Link>
                  </p>
                )}
                {rep.targetCommentBody && (
                  <p className="rounded-xl border border-line-soft bg-faint p-3 text-xs text-ink-soft">
                    &ldquo;{rep.targetCommentBody}&rdquo;
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "taxonomy" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-line-bold bg-surface p-6 space-y-4">
            <h2 className="text-sm font-semibold text-ink-soft">Categories</h2>
            <form onSubmit={handleCreateCategory} className="space-y-2">
              <div className="flex gap-2">
                <input
                  suppressHydrationWarning
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category name"
                  className="h-9.5 flex-1 rounded-full border border-line-bold bg-faint px-3.5 text-xs"
                />
                <button
                  suppressHydrationWarning
                  type="submit"
                  className="h-9.5 rounded-full bg-accent px-4 text-[13px] font-medium text-on-accent"
                >
                  Add
                </button>
              </div>
              <input
                suppressHydrationWarning
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short description"
                className="h-9 w-full rounded-full border border-line-bold bg-faint px-3.5 text-xs"
              />
            </form>

            <div className="divide-y divide-line-soft">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-ink-soft">{cat.name}</span>
                    <span className="ml-2 text-ink-cool">
                      ({cat.appCount ?? 0})
                    </span>
                  </div>
                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="text-ink-cool hover:text-red-600 dark:hover:text-red-400"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line-bold bg-surface p-6 space-y-4">
            <h2 className="text-sm font-semibold text-ink-soft">Tags</h2>
            <form onSubmit={handleCreateTag} className="flex gap-2">
              <input
                suppressHydrationWarning
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="New tag name"
                className="h-9.5 flex-1 rounded-full border border-line-bold bg-faint px-3.5 text-xs"
              />
              <button
                suppressHydrationWarning
                type="submit"
                className="h-9.5 rounded-full bg-accent px-4 text-[13px] font-medium text-on-accent"
              >
                Add
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line-bold bg-faint px-3 py-1 text-xs font-medium"
                >
                  <span>{tag.name}</span>
                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={() => handleDeleteTag(tag.id)}
                    aria-label={`Delete tag ${tag.name}`}
                    className="text-ink-cool hover:text-red-600 dark:hover:text-red-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "homepage" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-line-bold bg-surface p-6 space-y-4">
            <h2 className="text-sm font-semibold text-ink-soft">
              Homepage Sections
            </h2>
            <div className="space-y-2.5 text-xs">
              {(
                [
                  ["showFeatured", "Featured Apps"],
                  ["showTrending", "Trending This Week"],
                  ["showPopularMac", "Mac apps"],
                  ["showPopularMobile", "iOS apps"],
                  ["showRecentlyAdded", "Recently Added"],
                  ["showHiddenGems", "Hidden Gems"],
                  ["showCollections", "Curated Collections"],
                ] as Array<[keyof HomepageSectionsConfig, string]>
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-xl border border-line-soft px-3.5 py-2.5"
                >
                  <span className="font-semibold text-ink-soft">{label}</span>
                  <input
                    suppressHydrationWarning
                    type="checkbox"
                    checked={homepageConfig[key]}
                    onChange={(e) =>
                      handleSaveHomepageConfig({
                        ...homepageConfig,
                        [key]: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-accent"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-line-bold bg-surface p-6 space-y-3">
              <h2 className="text-sm font-semibold text-ink-soft">
                Curated Collections
              </h2>
              <div className="divide-y divide-line-soft">
                {collections.map((col) => (
                  <div
                    key={col.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-ink-soft">{col.title}</p>
                      <p className="text-ink-cool">@{col.owner.username}</p>
                    </div>
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => handleToggleCuratedCollection(col)}
                      className={`rounded-full px-3 py-1 text-[13px] font-medium ${
                        col.isCurated
                          ? "bg-subtle text-ink-soft"
                          : "border border-line-bold text-ink-cool"
                      }`}
                    >
                      {col.isCurated ? "Curated" : "Mark Curated"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-surface p-6 space-y-2">
              <h2 className="text-sm font-semibold text-ink-soft">
                Production Cleanup
              </h2>
              <p className="text-xs text-ink-cool">
                Safely remove all seeded demo apps, demo collections, and demo developer records before launching publicly.
              </p>
              <button
                suppressHydrationWarning
                type="button"
                onClick={handleRemoveDemoData}
                className="mt-2 rounded-full border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-2 text-[13px] font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50"
              >
                Remove all demo data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
