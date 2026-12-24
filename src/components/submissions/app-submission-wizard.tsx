"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Trash2, Upload } from "lucide-react";
import type {
  AppDetail,
  ApplePlatform,
  Category,
  PricingModel,
} from "@/lib/types";
import { getPlatformNames, PRICING_LABELS } from "@/lib/utils";
import { shrinkImage } from "@/lib/images";
import { PayButton } from "@/components/billing/checkout";
import { formatLaunchDay } from "@/lib/launch";
import type { ListingPayment } from "@/lib/billing/listing";
import { useToast } from "@/components/ui/toast-provider";

const STEPS = ["About", "Platform and price", "Images and links", "Launch"];

const PLATFORM_OPTIONS = [
  { label: "Mac", stored: ["macos"], added: "macos" },
  { label: "iOS", stored: ["iphone", "ipad"], added: "iphone" },
] satisfies Array<{
  label: string;
  stored: ApplePlatform[];
  added: ApplePlatform;
}>;

export function AppSubmissionWizard({
  categories,
  mode = "create",
  existingApp,
  payment,
  launchWeeks = [],
}: {
  categories: Category[];
  mode?: "create" | "edit";
  existingApp?: AppDetail;
  payment: ListingPayment;
  /** The weeks to choose from when creating; My apps changes it later. */
  launchWeeks?: string[];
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
    existingApp?.platforms.flatMap((p): ApplePlatform[] =>
      p === "universal" ? ["macos", "iphone"] : [p]
    ) ?? ["macos"]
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
  const [launchWeek, setLaunchWeek] = useState(launchWeeks[0] ?? "");

  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [uploadingShot, setUploadingShot] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedApp, setSubmittedApp] = useState<{
    id: string;
    slug: string;
    status: string;
    name: string;
  } | null>(null);

  function togglePlatform({ stored, added }: (typeof PLATFORM_OPTIONS)[number]) {
    setPlatforms((prev) => {
      const others = prev.filter((p) => !stored.some((s) => s === p));
      return others.length < prev.length ? others : [...others, added];
    });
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
        return "Choose Mac, iOS or both.";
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
          ...(launchWeek && { launchWeek }),
          ...(canSubmit && { submitMode }),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save application.");
        return;
      }

      setSubmittedApp({
        id: data.app.id,
        slug: data.app.slug,
        status: data.app.status,
        name: data.app.name,
      });
    } catch {
      setError("Network error while saving.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedApp) {
    const isDraft = submittedApp.status === "draft";
    const mustPay = canSubmit && isDraft && payment.state === "open";
    return (
      <div className="rounded-2xl bg-faint px-6 py-14 text-center" role="status">
        {iconUrl && (
          <img
            src={iconUrl}
            alt=""
            className="mx-auto h-20 w-20 rounded-[19px] object-cover"
          />
        )}
        <h2 className="mt-5 text-2xl font-semibold tracking-[-0.025em]">
          {!canSubmit
            ? "Changes saved"
            : isDraft
              ? `${submittedApp.name} is saved`
              : `${submittedApp.name} is in review`}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-ink-muted">
          {!canSubmit
            ? "Your listing is up to date."
            : mustPay
              ? "Pay to send it to review, or come back to it any time in My apps."
              : isDraft && payment.state === "closed"
                ? "Payments open soon. Until then it waits as a draft in My apps."
                : isDraft
                  ? "Finish it any time in My apps."
                  : "We will let you know when it is approved. You can change the launch week in My apps."}
        </p>
        <div className="mt-6 flex flex-wrap items-start justify-center gap-x-6 gap-y-3">
          {mustPay && <PayButton appId={submittedApp.id} price={payment.price} />}
          <Link href="/submissions" className="py-2 text-sm text-accent-text hover:underline">
            My apps
          </Link>
          <Link
            href={`/apps/${submittedApp.slug}`}
            className="py-2 text-sm text-accent-text hover:underline"
          >
            Preview page
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <ol className="mb-8 grid grid-cols-4 gap-2">
        {STEPS.map((label, idx) => (
          <li key={label}>
            <button
              suppressHydrationWarning
              type="button"
              disabled={idx > step}
              aria-current={idx === step ? "step" : undefined}
              onClick={() => setStep(idx)}
              className={`w-full border-t-[3px] pt-2.5 text-left text-[13px] ${
                idx <= step ? "border-accent" : "border-line"
              } ${idx === step ? "font-medium text-ink" : "text-ink-muted"}`}
            >
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{idx + 1}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="space-y-5">
        {error && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {step === 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
                  App name *
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Raycast"
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
              <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
                className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
                Full description *
              </label>
              <textarea
                suppressHydrationWarning
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What it does, who it is for, and what makes it good."
                className="w-full rounded-xl border border-line-bold bg-surface p-3.5 text-sm focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
              <label className="block text-[13px] font-medium text-ink-soft mb-2">
                Where does it run? *
              </label>
              <div className="grid grid-cols-2 gap-3">
                {PLATFORM_OPTIONS.map((option) => {
                  const active = option.stored.some((p) => platforms.includes(p));
                  return (
                    <button
                      suppressHydrationWarning
                      key={option.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => togglePlatform(option)}
                      className={`h-14 rounded-xl text-[17px] font-medium ${
                        active
                          ? "ring-2 ring-accent"
                          : "bg-faint text-ink-muted hover:bg-subtle"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
              <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
              <label className="block text-[13px] font-medium text-ink-soft mb-2">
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
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line-bold bg-surface px-4 py-2 text-[13px] font-medium text-ink-soft hover:bg-hover">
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
                  placeholder="Or paste an image URL"
                  className="h-10 flex-1 min-w-[200px] rounded-xl border border-line-bold bg-surface px-3.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-ink-soft mb-2">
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
                  <label className="flex h-20 w-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl bg-faint text-xs font-medium text-ink-cool hover:border-ink-soft">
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
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
                  <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
                  <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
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
            <div className="flex items-start gap-4 rounded-2xl border border-line-soft bg-faint p-4">
              {iconUrl && (
                <img
                  src={iconUrl}
                  alt={name}
                  className="h-14 w-14 rounded-2xl border border-line-soft object-cover"
                />
              )}
              <div>
                <h3 className="text-base font-semibold text-ink-soft">{name}</h3>
                <p className="text-sm text-ink-cool">{tagline}</p>
                <p className="mt-1 text-xs text-ink-cool">
                  {getPlatformNames(platforms).join(" · ")} ·{" "}
                  {PRICING_LABELS[pricingModel]}
                  {priceDisplay ? ` (${priceDisplay})` : ""}
                </p>
              </div>
            </div>

            {launchWeeks.length > 0 && (
              <div>
                <label
                  htmlFor="launch-week"
                  className="mb-1.5 block text-[13px] font-medium text-ink-soft"
                >
                  Launch day
                </label>
                <select
                  id="launch-week"
                  suppressHydrationWarning
                  value={launchWeek}
                  onChange={(e) => setLaunchWeek(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line-bold bg-surface px-3.5 text-sm"
                >
                  {launchWeeks.map((week) => (
                    <option key={week} value={week}>
                      {formatLaunchDay(week)}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[13px] text-ink-muted">
                  Voting runs from Monday to Sunday (UTC). If the review is not
                  done in time, you launch the Monday after.
                </p>
              </div>
            )}

            {mode === "create" && (
              <div>
                <label className="block text-[13px] font-medium text-ink-soft mb-1.5">
                  Note to the reviewer (optional)
                </label>
                <textarea
                  suppressHydrationWarning
                  rows={3}
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  placeholder="For example a TestFlight link or a trial licence."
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
            className="inline-flex h-10 items-center gap-1 rounded-full border border-line-bold bg-surface px-4 text-[13px] font-medium text-ink-soft disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              suppressHydrationWarning
              type="button"
              onClick={nextStep}
              className="inline-flex h-10 items-center gap-1 rounded-full bg-accent px-6 text-[13px] font-medium text-on-accent hover:bg-accent-hover"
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
                  className="h-10 rounded-full border border-line-bold bg-surface px-4 text-[13px] font-medium text-ink-soft"
                >
                  Save draft
                </button>
              )}
              <button
                suppressHydrationWarning
                type="button"
                disabled={submitting}
                onClick={() => handleFinalSubmit("pending")}
                className="h-10 rounded-full bg-accent text-on-accent hover:bg-accent-hover px-6 text-[13px] font-medium disabled:opacity-50"
              >
                {submitting
                  ? "Saving..."
                  : canSubmit
                    ? payment.state === "open"
                      ? "Save and continue to payment"
                      : payment.state === "closed"
                        ? "Save app"
                        : "Submit for review"
                    : "Save changes"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
