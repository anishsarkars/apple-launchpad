"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, Check } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/utils";

export function NotifyButton({
  appId,
  appSlug,
  appName,
  initialFollowing,
  isAuthenticated,
  size = "sm",
}: {
  appId: string;
  appSlug: string;
  appName: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
  size?: "sm" | "lg";
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);
  const Icon = following ? Check : Bell;

  async function toggle() {
    if (!isAuthenticated) {
      router.push(`/auth/login?next=/apps/${appSlug}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/apps/${appId}/notify`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFollowing(data.isFollowing);
        if (data.isFollowing) {
          showToast(`We will tell you when ${appName} launches.`, "success");
        }
      } else {
        showToast(data.error || "Could not save that.", "error");
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      suppressHydrationWarning
      onClick={toggle}
      disabled={busy}
      aria-pressed={following}
      aria-label={`Notify me when ${appName} launches`}
      className={cn(
        "relative z-20 inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-medium transition-colors",
        size === "lg" ? "h-10 px-6 text-[15px]" : "h-8 min-w-8 px-2 text-[13px] sm:px-3.5",
        following
          ? "bg-subtle text-ink-muted"
          : size === "lg"
            ? "bg-accent text-on-accent hover:bg-accent-hover"
            : "bg-subtle hover:bg-accent hover:text-on-accent"
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
      <span className={cn(size === "sm" && "hidden sm:inline")}>
        {following ? "On the list" : "Notify me"}
      </span>
    </button>
  );
}
