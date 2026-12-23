"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderHeart, Lock, Plus, Sparkles } from "lucide-react";
import type { Collection } from "@/lib/types";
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-[-0.025em] text-[#18181B]">
            Collections
          </h1>
          <p className="mt-1.5 text-sm text-[#6B7280]">
            Curated app wishlists created by the community and Launchpad editors.
          </p>
        </div>

        {isAuthenticated ? (
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => setFormOpen(!formOpen)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#18181B] text-white hover:bg-[#27272A] px-5 text-xs font-bold shadow-xs"
          >
            <Plus className="h-4 w-4" />
            New Collection
          </button>
        ) : (
          <Link
            href="/auth/login?next=/collections"
            className="inline-flex h-10 items-center rounded-full border border-[#18181B] bg-white px-5 text-xs font-semibold text-[#18181B] hover:bg-[#F7F7F7]"
          >
            Sign in to create a collection
          </Link>
        )}
      </div>

      {formOpen && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[#DDDDDD] bg-white p-6 shadow-[0_6px_16px_rgba(0,0,0,0.06)] space-y-4"
        >
          <h2 className="text-base font-bold text-[#18181B]">
            Create a new collection
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                Title
              </label>
              <input
                suppressHydrationWarning
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Essential Apps for Developers"
                className="h-10 w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 text-sm focus:border-[#18181B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                Visibility
              </label>
              <select
                suppressHydrationWarning
                value={isPublic ? "public" : "private"}
                onChange={(e) => setIsPublic(e.target.value === "public")}
                className="h-10 w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 text-sm"
              >
                <option value="public">Public (shareable link)</option>
                <option value="private">Private (only visible to you)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
              Description
            </label>
            <textarea
              suppressHydrationWarning
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What brings these apps together?"
              className="w-full rounded-xl border border-[#DDDDDD] bg-white p-3 text-sm focus:border-[#18181B] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-full border border-[#DDDDDD] px-4 py-2 text-xs font-semibold text-[#18181B]"
            >
              Cancel
            </button>
            <button
              suppressHydrationWarning
              type="submit"
              disabled={creating}
              className="rounded-full bg-[#18181B] text-white hover:bg-[#27272A] px-5 py-2 text-xs font-bold disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create collection"}
            </button>
          </div>
        </form>
      )}

      {collections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDDDDD] bg-[#F7F7F7] p-12 text-center text-sm text-[#6B7280]">
          No collections yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => (
            <Link
              key={col.id}
              href={`/collections/${col.slug}`}
              className="group rounded-2xl border border-[#DDDDDD] bg-white p-6 transition-all hover:shadow-[0_6px_16px_rgba(0,0,0,0.08)]"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#18181B]">
                    <FolderHeart className="h-4 w-4" />
                    {col.appCount} apps
                  </span>
                  {col.isCurated && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] px-2 py-0.5 text-[10.5px] font-semibold text-[#18181B]">
                      <Sparkles className="h-2.5 w-2.5" />
                      Curated
                    </span>
                  )}
                  {!col.isPublic && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F7F7] px-2 py-0.5 text-[10.5px] text-[#6B7280]">
                      <Lock className="h-2.5 w-2.5" />
                      Private
                    </span>
                  )}
                </div>
                <span>@{col.owner.username}</span>
              </div>

              <h2 className="mt-3 text-[16px] font-bold text-[#18181B] group-hover:text-[#18181B] transition-colors">
                {col.title}
              </h2>
              {col.description && (
                <p className="mt-1.5 line-clamp-2 text-[13.5px] text-[#6B7280]">
                  {col.description}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
