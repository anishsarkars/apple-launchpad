"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Trash2, Upload } from "lucide-react";
import type {
  AppDetail,
  ApplePlatform,
  Category,
  PricingModel,
} from "@/lib/types";
import { PLATFORM_LABELS, PRICING_LABELS } from "@/lib/utils";
import { shrinkImage } from "@/lib/images";
import { useToast } from "@/components/ui/toast-provider";

const STEPS = [
  "App Identity",
  "Platforms & Pricing",
  "Media & Links",
  "Review & Submit",
];

export function AppSubmissionWizard({
  categories,
  mode = "create",
  existingApp,
}: {
  categories: Category[];
  mode?: "create" | "edit";
  existingApp?: AppDetail;
}) {
  const { showToast } = useToast();
  // Drafts and rejected apps still have to go (back) to review.
  const canSubmit =
    mode === "create" ||
    existingApp?.status === "draft" ||
    existingApp?.status === "rejected";
  const [step, setStep] = useState(0);

  const [name, setName] = useState(existingApp?.name ?? "");
  const [tagline, setTagline] = useState(existingApp?.tagline ?? "");
  const [description, setDescription] = useState(existingApp?.description ?? "");
  const [categoryId, setCategoryId] = useState(
    existingApp?.category.id ?? categories[0]?.id ?? ""
  );
  const [tagsInput, setTagsInput] = useState(
    existingApp?.tags.map((t) => t.name).join(", ") ?? ""
  );

  const [platforms, setPlatforms] = useState<ApplePlatform[]>(
    existingApp?.platforms ?? ["macos"]
  );
  const [pricingModel, setPricingModel] = useState<PricingModel>(
    existingApp?.pricingModel ?? "free"
  );
  const [priceDisplay, setPriceDisplay] = useState(
    existingApp?.priceDisplay ?? ""
  );
  const [version, setVersion] = useState(existingApp?.version ?? "");

  const [iconUrl, setIconUrl] = useState(existingApp?.iconUrl ?? "");
  const [screenshots, setScreenshots] = useState<string[]>(
    existingApp?.screenshots ?? []
  );
  const [videoUrl, setVideoUrl] = useState(existingApp?.videoUrl ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(existingApp?.websiteUrl ?? "");
  const [appStoreUrl, setAppStoreUrl] = useState(
    existingApp?.appStoreUrl ?? ""
  );
  const [macAppStoreUrl, setMacAppStoreUrl] = useState(
    existingApp?.macAppStoreUrl ?? ""
  );
  const [developerName, setDeveloperName] = useState(
    existingApp?.developerFull.name ?? ""
  );
  const [developerWebsiteUrl, setDeveloperWebsiteUrl] = useState(
    existingApp?.developerFull.websiteUrl ?? ""
  );
  const [submissionNotes, setSubmissionNotes] = useState("");

  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [uploadingShot, setUploadingShot] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedApp, setSubmittedApp] = useState<{
    slug: string;
    status: string;
    name: string;
  } | null>(null);

  function togglePlatform(p: ApplePlatform) {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }

  async function uploadImage(
    file: File,
    folder: "icons" | "screenshots"
  ): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", await shrinkImage(file));
    fd.append("folder", folder);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || "Image upload failed.", "error");
      return null;
    }
    return data.url;
  }

  async function handleIconUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIcon(true);
    try {
      const url = await uploadImage(file, "icons");
      if (url) {
        setIconUrl(url);
        showToast("App icon uploaded.", "success");
      }
    } catch {
      showToast("Network error while uploading.", "error");
    } finally {
      setUploadingIcon(false);
    }
  }

  async function handleScreenshotUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingShot(true);
    try {
      let uploaded = 0;
      for (const file of files.slice(0, 8 - screenshots.length)) {
        const url = await uploadImage(file, "screenshots");
        if (!url) continue;
        setScreenshots((prev) => [...prev, url]);
        uploaded++;
      }
      if (uploaded > 0) showToast("Screenshots uploaded.", "success");
    } catch {
      showToast("Network error while uploading.", "error");
    } finally {
      setUploadingShot(false);
    }
  }

  function validateStep(currentStep: number): string | null {
    if (currentStep === 0) {
      if (name.trim().length < 2) return "App name is required.";
      if (tagline.trim().length < 8)
        return "Tagline should be at least 8 characters.";
      if (description.trim().length < 30)
        return "Description should be at least 30 characters.";
      if (!categoryId) return "Select a category.";
    }
    if (currentStep === 1) {
      if (platforms.length === 0)
        return "Select at least one supported Apple platform.";
    }
    if (currentStep === 2) {
      if (!iconUrl.trim()) return "Upload an app icon or enter an icon URL.";
      if (screenshots.length === 0)
        return "Add at least one screenshot or product preview.";
      if (!websiteUrl.trim().startsWith("http"))
        return "Enter a valid official website URL (https://...).";
      if (mode === "create" && developerName.trim().length < 2)
        return "Developer or company name is required.";
    }
    return null;
  }

  function nextStep() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  async function handleFinalSubmit(submitMode: "draft" | "pending") {
    for (let i = 0; i <= 2; i++) {
      const err = validateStep(i);
      if (err) {
        setError(err);
        setStep(i);
        return;
      }
    }

    setError("");
    setSubmitting(true);
    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    try {
      const endpoint =
        mode === "edit" && existingApp
          ? `/api/apps/${existingApp.id}`
          : "/api/apps";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          tagline,
          description,
          iconUrl,
          screenshots,
          videoUrl,
          platforms,
          categoryId,
          pricingModel,
          priceDisplay,
          websiteUrl,
          appStoreUrl,
          macAppStoreUrl,
          developerName,
          developerWebsiteUrl,
          version,
          tags: parsedTags,
          submissionNotes,
          ...(canSubmit && { submitMode }),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save application.");
        return;
      }

      setSubmittedApp({
        slug: data.app.slug,
        status: data.app.status,
        name: data.app.name,
      });
      showToast(
        !canSubmit
          ? "Application details updated."
          : submitMode === "draft"
            ? "Saved as draft."
            : "Submitted for curator review.",
        "success"
      );
    } catch {
      setError("Network error while saving.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedApp) {
    return (
      <div className="rounded-3xl border border-line-bold bg-surface p-8 text-center shadow-[0_6px_16px_rgba(0,0,0,0.06)] space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-ink-soft">
          <Check className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-ink-soft">
          {!canSubmit
            ? `${submittedApp.name} updated`
            : submittedApp.status === "draft"
              ? `${submittedApp.name} saved as draft`
              : `${submittedApp.name} submitted for review`}
        </h2>
        <p className="mx-auto max-w-md text-sm text-ink-cool">
          {!canSubmit
            ? "Your changes have been saved."
            : submittedApp.status === "pending"
              ? "Our team will review it. Once approved, your app will appear in the public directory."
              : "You can finish and submit your draft anytime from My Submissions."}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Link
            href="/submissions"
            className="rounded-full bg-ink-soft px-5 py-2.5 text-xs font-semibold text-on-ink"
          >
            View My Submissions
          </Link>
          <Link
            href={`/apps/${submittedApp.slug}`}
            className="rounded-full border border-line-bold bg-surface px-5 py-2.5 text-xs font-semibold text-ink-soft"
          >
            Preview App Page
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Airbnb-style Stepper */}
      <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {STEPS.map((label, idx) => (
          <li key={label}>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => idx <= step && setStep(idx)}
              className={`flex w-full items-center gap-2 rounded-full border px-3.5 py-2 text-left text-xs transition-colors ${
                idx === step
                  ? "border-ink-soft bg-subtle font-bold text-ink-soft"
                  : idx < step
                    ? "border-ink-soft bg-surface font-semibold text-ink-soft"
                    : "border-line-soft bg-shell text-ink-cool"
              }`}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[10px]">
                {idx < step ? "✓" : idx + 1}
              </span>
              <span className="truncate">{label}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="rounded-3xl border border-line-bold bg-surface p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.04)] space-y-5">
        {error && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {step === 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  App name *
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Raycast"
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm focus:border-ink-soft focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Category *
                </label>
                <select
                  suppressHydrationWarning
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                Short tagline * (1 sentence)
              </label>
              <input
                suppressHydrationWarning
                type="text"
                required
                maxLength={120}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="A concise one-line summary of what the app does."
                className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm focus:border-ink-soft focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                Full description *
              </label>
              <textarea
                suppressHydrationWarning
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain key features, Apple platform craft, and who it is built for..."
                className="w-full rounded-xl border border-line-bold bg-surface p-3.5 text-sm focus:border-ink-soft focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                Tags (comma-separated, up to 8)
              </label>
              <input
                suppressHydrationWarning
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="SwiftUI, Apple Silicon, Keyboard-First"
                className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-2">
                Supported Apple platforms *
              </label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(Object.keys(PLATFORM_LABELS) as ApplePlatform[]).map((p) => {
                  const active = platforms.includes(p);
                  return (
                    <button
                      suppressHydrationWarning
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-ink-soft bg-subtle text-ink-soft"
                          : "border-line-bold bg-surface text-ink-soft hover:border-ink-soft"
                      }`}
                    >
                      {PLATFORM_LABELS[p]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Pricing model *
                </label>
                <select
                  suppressHydrationWarning
                  value={pricingModel}
                  onChange={(e) =>
                    setPricingModel(e.target.value as PricingModel)
                  }
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                >
                  {(Object.keys(PRICING_LABELS) as PricingModel[]).map((m) => (
                    <option key={m} value={m}>
                      {PRICING_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Price details (optional)
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  value={priceDisplay}
                  onChange={(e) => setPriceDisplay(e.target.value)}
                  placeholder="e.g. $19.99 one-time or Free tier + $8/mo"
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                />
              </div>
            </div>

            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                Current version (optional)
              </label>
              <input
                suppressHydrationWarning
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="e.g. 2.4.1"
                className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm font-mono"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-2">
                App icon * (PNG, JPEG, or WebP)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {iconUrl && (
                  <img
                    src={iconUrl}
                    alt="Uploaded icon"
                    className="h-14 w-14 rounded-2xl border border-line-soft object-cover"
                  />
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink-soft bg-surface px-4 py-2 text-xs font-semibold text-ink-soft hover:bg-hover">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingIcon ? "Uploading..." : "Upload icon"}</span>
                  <input
                    suppressHydrationWarning
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleIconUpload}
                    className="hidden"
                  />
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder="Or paste /seed/... or https://... icon URL"
                  className="h-10 flex-1 min-w-[200px] rounded-xl border border-line-bold bg-surface px-3.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-2">
                Screenshots * (1–8 images)
              </label>
              <div className="flex flex-wrap gap-3">
                {screenshots.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    className="relative h-20 w-32 overflow-hidden rounded-xl border border-line-bold"
                  >
                    <img
                      src={src}
                      alt={`Screenshot ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() =>
                        setScreenshots((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Remove screenshot"
                      className="absolute right-1 top-1 rounded-full bg-surface/95 p-1 text-red-600 dark:text-red-400 shadow"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {screenshots.length < 8 && (
                  <label className="flex h-20 w-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-bold bg-shell text-xs font-medium text-ink-cool hover:border-ink-soft">
                    <Upload className="h-4 w-4" />
                    <span>{uploadingShot ? "Uploading..." : "Add image"}</span>
                    <input
                      suppressHydrationWarning
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleScreenshotUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Official website *
                </label>
                <input
                  suppressHydrationWarning
                  type="url"
                  required
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourapp.com"
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Promotional video URL (optional)
                </label>
                <input
                  suppressHydrationWarning
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Apple App Store URL (optional)
                </label>
                <input
                  suppressHydrationWarning
                  type="url"
                  value={appStoreUrl}
                  onChange={(e) => setAppStoreUrl(e.target.value)}
                  placeholder="https://apps.apple.com/..."
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Mac App Store URL (optional)
                </label>
                <input
                  suppressHydrationWarning
                  type="url"
                  value={macAppStoreUrl}
                  onChange={(e) => setMacAppStoreUrl(e.target.value)}
                  placeholder="https://apps.apple.com/..."
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                />
              </div>
            </div>

            {mode === "create" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                    Developer / company name *
                  </label>
                  <input
                    suppressHydrationWarning
                    type="text"
                    required
                    value={developerName}
                    onChange={(e) => setDeveloperName(e.target.value)}
                    placeholder="e.g. Cultured Code"
                    className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                    Developer website (optional)
                  </label>
                  <input
                    suppressHydrationWarning
                    type="url"
                    value={developerWebsiteUrl}
                    onChange={(e) => setDeveloperWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-start gap-4 rounded-2xl border border-line-soft bg-shell p-4">
              {iconUrl && (
                <img
                  src={iconUrl}
                  alt={name}
                  className="h-14 w-14 rounded-2xl border border-line-soft object-cover"
                />
              )}
              <div>
                <h3 className="text-base font-bold text-ink-soft">{name}</h3>
                <p className="text-sm text-ink-cool">{tagline}</p>
                <p className="mt-1 text-xs text-ink-cool">
                  {platforms.map((p) => PLATFORM_LABELS[p]).join(" · ")} ·{" "}
                  {PRICING_LABELS[pricingModel]}
                  {priceDisplay ? ` (${priceDisplay})` : ""}
                </p>
              </div>
            </div>

            {mode === "create" && (
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Notes for curators (optional)
                </label>
                <textarea
                  suppressHydrationWarning
                  rows={3}
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  placeholder="Share anything helpful for our review team (TestFlight link, indie background, etc.)"
                  className="w-full rounded-xl border border-line-bold bg-surface p-3.5 text-sm"
                />
              </div>
            )}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-5">
          <button
            suppressHydrationWarning
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex h-10 items-center gap-1 rounded-full border border-line-bold bg-surface px-4 text-xs font-semibold text-ink-soft disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              suppressHydrationWarning
              type="button"
              onClick={nextStep}
              className="inline-flex h-10 items-center gap-1 rounded-full bg-ink-soft px-5 text-xs font-semibold text-on-ink hover:bg-black dark:hover:bg-white"
            >
              Continue
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <div className="flex flex-wrap gap-2">
              {canSubmit && (
                <button
                  suppressHydrationWarning
                  type="button"
                  disabled={submitting}
                  onClick={() => handleFinalSubmit("draft")}
                  className="h-10 rounded-full border border-line-bold bg-surface px-4 text-xs font-semibold text-ink-soft"
                >
                  Save as Draft
                </button>
              )}
              <button
                suppressHydrationWarning
                type="button"
                disabled={submitting}
                onClick={() => handleFinalSubmit("pending")}
                className="h-10 rounded-full bg-ink-soft text-on-ink hover:bg-ink-hover px-6 text-xs font-bold disabled:opacity-50"
              >
                {submitting
                  ? "Saving..."
                  : canSubmit
                    ? "Submit for Review"
                    : "Save Changes"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
