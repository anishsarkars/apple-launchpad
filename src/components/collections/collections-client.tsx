"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import type { Collection } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { GroupTile } from "@/components/ui/tile";
import { useToast } from "@/components/ui/toast-provider";

export function CollectionsClient({
  initialCollections,
  isAuthenticated,
}: {
  initialCollections: Collection[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [collections, setCollections] = useState(initialCollections);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, isPublic }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not create collection.", "error");
        return;
      }
      setCollections((prev) => [data.collection, ...prev]);
      setTitle("");
      setDescription("");
      setFormOpen(false);
      showToast("Collection created.", "success");
      router.push(`/collections/${data.collection.slug}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Collections" count={collections.length}>

        {isAuthenticated ? (
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent text-on-accent hover:bg-accent-hover px-5 text-[13px] font-medium"
          >
            <Plus className="h-4 w-4" />
            New collection
          </button>
        ) : (
          <Link
            href="/auth/login?next=/collections"
            className="inline-flex h-10 items-center rounded-full border border-line-bold bg-surface px-5 text-[13px] font-medium text-ink-soft hover:bg-hover"
          >
            Sign in to create a collection
          </Link>
        )}
      </PageHeader>

      {formOpen && (
        <form
          onSubmit={handleCreate}
          className="rounded-md border border-line-bold bg-surface p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-ink-soft">
            Create a new collection
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
                Title
              </label>
              <input
                suppressHydrationWarning
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Essential Apps for Developers"
                className="h-10 w-full rounded-md border border-line-bold bg-surface px-3.5 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
                Visibility
              </label>
              <select
                suppressHydrationWarning
                value={isPublic ? "public" : "private"}
                onChange={(e) => setIsPublic(e.target.value === "public")}
                className="h-10 w-full rounded-md border border-line-bold bg-surface px-3.5 text-sm"
              >
                <option value="public">Public (shareable link)</option>
                <option value="private">Private (only visible to you)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
              Description
            </label>
            <textarea
              suppressHydrationWarning
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What brings these apps together?"
              className="w-full rounded-md border border-line-bold bg-surface p-3 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-full border border-line-bold px-4 py-2 text-[13px] font-medium text-ink-soft"
            >
              Cancel
            </button>
            <button
              suppressHydrationWarning
              type="submit"
              disabled={creating}
              className="rounded-full bg-accent text-on-accent hover:bg-accent-hover px-5 py-2 text-[13px] font-medium disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create collection"}
            </button>
          </div>
        </form>
      )}

      {collections.length === 0 ? (
        <div className="rounded-md bg-faint p-12 text-center text-sm text-ink-cool">
          No collections yet.
        </div>
      ) : (
        <div className="tiles">
          {collections.map((col) => (
            <GroupTile
              key={col.id}
              href={`/collections/${col.slug}`}
              label={`${col.appCount} ${col.appCount === 1 ? "app" : "apps"}${col.isPublic ? "" : " · Private"}`}
              title={col.title}
              covers={col.covers}
            />
          ))}
        </div>
      )}
    </div>
  );
}
