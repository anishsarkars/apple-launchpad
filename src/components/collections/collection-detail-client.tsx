"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  Edit3,
  Globe,
  Lock,
  Plus,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import type { AppSummary, Collection } from "@/lib/types";
import { AppCard } from "@/components/ui/app-card";
import { useToast } from "@/components/ui/toast-provider";

export function CollectionDetailClient({
  initialCollection,
  canEdit,
  isAuthenticated,
  availableApps,
}: {
  initialCollection: Collection;
  canEdit: boolean;
  isAuthenticated: boolean;
  availableApps: AppSummary[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [collection, setCollection] = useState(initialCollection);
  const [apps, setApps] = useState<AppSummary[]>(initialCollection.apps ?? []);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(initialCollection.title);
  const [description, setDescription] = useState(initialCollection.description);
  const [isPublic, setIsPublic] = useState(initialCollection.isPublic);
  const [saving, setSaving] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState("");

  const existingIds = new Set(apps.map((a) => a.id));
  const addableApps = availableApps.filter((a) => !existingIds.has(a.id));

  async function handleSaveMeta(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/collections/${collection.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, isPublic }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not update collection.", "error");
        return;
      }
      setCollection(data.collection);
      setEditing(false);
      showToast("Collection updated.", "success");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddApp() {
    if (!selectedAppId) return;
    const res = await fetch(`/api/collections/${collection.id}/apps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appId: selectedAppId }),
    });
    if (res.ok) {
      const added = availableApps.find((a) => a.id === selectedAppId);
      if (added) setApps((prev) => [added, ...prev]);
      setSelectedAppId("");
      showToast("Added app to collection.", "success");
    }
  }

  async function handleRemoveApp(appId: string) {
    const res = await fetch(`/api/collections/${collection.id}/apps`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appId }),
    });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== appId));
      showToast("Removed from collection.", "success");
    }
  }

  async function handleDeleteCollection() {
    if (!confirm(`Delete collection "${collection.title}"? This cannot be undone.`)) {
      return;
    }
    const res = await fetch(`/api/collections/${collection.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Collection deleted.", "success");
      router.push("/collections");
      router.refresh();
    }
  }

  async function handleShare() {
    const url = window.location.href;
    await navigator.clipboard.writeText(url).catch(() => {});
    showToast("Collection link copied to clipboard.", "success");
  }

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-line-bold bg-surface p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-cool">
              <span className="inline-flex items-center gap-1 font-medium text-ink-soft">
                {collection.isPublic ? (
                  <>
                    <Globe className="h-3.5 w-3.5" />
                    Public collection
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Private collection
                  </>
                )}
              </span>
              <span>·</span>
              <Link
                href={`/u/${collection.owner.username}`}
                className="hover:text-ink-soft hover:underline"
              >
                by {collection.owner.fullName} (@{collection.owner.username})
              </Link>
              <span>·</span>
              <span className="tabular-nums">{apps.length} apps</span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-[-0.025em] text-ink-soft sm:text-3xl">
              {collection.title}
            </h1>
            {collection.description && (
              <p className="mt-2 text-[15px] leading-relaxed text-ink-cool">
                {collection.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {collection.isPublic && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={handleShare}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-bold bg-surface px-4 text-xs font-semibold text-ink-soft hover:border-ink-soft"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            )}
            {canEdit && (
              <>
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={() => setEditing(!editing)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-bold bg-surface px-4 text-xs font-semibold text-ink-soft hover:border-ink-soft"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={handleDeleteCollection}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-200 dark:border-red-900 bg-surface px-4 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>

        {editing && canEdit && (
          <form
            onSubmit={handleSaveMeta}
            className="mt-6 border-t border-line-soft pt-5 space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1">
                  Title
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1">
                  Visibility
                </label>
                <select
                  suppressHydrationWarning
                  value={isPublic ? "public" : "private"}
                  onChange={(e) => setIsPublic(e.target.value === "public")}
                  className="h-10 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1">
                Description
              </label>
              <textarea
                suppressHydrationWarning
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-line-bold bg-surface p-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1 rounded-full border border-line-bold px-4 py-1.5 text-xs font-semibold"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
              <button
                suppressHydrationWarning
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1 rounded-full bg-ink-soft text-on-ink hover:bg-ink-hover px-4 py-1.5 text-xs font-bold"
              >
                <Check className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        )}

        {canEdit && addableApps.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line-soft pt-5">
            <select
              suppressHydrationWarning
              value={selectedAppId}
              onChange={(e) => setSelectedAppId(e.target.value)}
              aria-label="Choose an app to add"
              className="h-10 flex-1 min-w-[200px] rounded-full border border-line-bold bg-shell px-4 text-xs text-ink-soft"
            >
              <option value="">Add an application to this collection…</option>
              {addableApps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} — {a.category.name}
                </option>
              ))}
            </select>
            <button
              suppressHydrationWarning
              type="button"
              disabled={!selectedAppId}
              onClick={handleAddApp}
              className="inline-flex h-10 items-center gap-1 rounded-full bg-ink-soft px-4 text-xs font-semibold text-on-ink disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Add app
            </button>
          </div>
        )}
      </div>

      {apps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-bold bg-shell p-12 text-center text-sm text-ink-cool">
          No applications in this collection yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => (
            <div key={app.id} className="relative">
              <AppCard app={app} isAuthenticated={isAuthenticated} />
              {canEdit && (
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={() => handleRemoveApp(app.id)}
                  title={`Remove ${app.name} from collection`}
                  className="mt-2 text-xs font-medium text-ink-cool hover:text-red-600 dark:hover:text-red-400"
                >
                  Remove from collection
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
