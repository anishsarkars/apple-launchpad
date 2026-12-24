"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3 } from "lucide-react";
import type { Developer } from "@/lib/types";
import { useToast } from "@/components/ui/toast-provider";

export function DeveloperEditForm({ developer }: { developer: Developer }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(developer.name);
  const [description, setDescription] = useState(developer.description);
  const [websiteUrl, setWebsiteUrl] = useState(developer.websiteUrl || "");
  const [twitterUrl, setTwitterUrl] = useState(developer.twitterUrl || "");
  const [githubUrl, setGithubUrl] = useState(developer.githubUrl || "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/developers/${developer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          websiteUrl,
          twitterUrl,
          githubUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to update developer profile.", "error");
        return;
      }
      setOpen(false);
      showToast("Developer profile updated.", "success");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <button
        suppressHydrationWarning
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-bold bg-surface px-4 text-[13px] font-medium text-ink-soft hover:border-ink-soft"
      >
        <Edit3 className="h-3.5 w-3.5" />
        Edit developer profile
      </button>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 rounded-2xl border border-line-soft bg-faint p-5 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-1">
                Name
              </label>
              <input
                suppressHydrationWarning
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-1">
                Website URL
              </label>
              <input
                suppressHydrationWarning
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-medium text-ink-soft mb-1">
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-1">
                X / Twitter URL
              </label>
              <input
                suppressHydrationWarning
                type="url"
                value={twitterUrl}
                onChange={(e) => setTwitterUrl(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-1">
                GitHub URL
              </label>
              <input
                suppressHydrationWarning
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-line-bold bg-surface px-4 py-1.5 text-[13px] font-medium"
            >
              Cancel
            </button>
            <button
              suppressHydrationWarning
              type="submit"
              disabled={saving}
              className="rounded-full bg-accent text-on-accent hover:bg-accent-hover px-5 py-1.5 text-[13px] font-medium"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
