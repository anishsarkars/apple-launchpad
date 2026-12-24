"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { formatWeek } from "@/lib/launch";

/** Changes the launch week of an app that has not launched. */
export function WeekSelect({
  appId,
  appName,
  value,
  weeks,
}: {
  appId: string;
  appName: string;
  value: string;
  weeks: string[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [week, setWeek] = useState(value);
  const [busy, setBusy] = useState(false);

  async function change(next: string) {
    const previous = week;
    setWeek(next);
    setBusy(true);
    try {
      const res = await fetch(`/api/apps/${appId}/launch`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Launch week changed.", "success");
        router.refresh();
      } else {
        setWeek(previous);
        showToast(data.error || "Could not change the week.", "error");
      }
    } catch {
      setWeek(previous);
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <select
      suppressHydrationWarning
      value={week}
      disabled={busy}
      onChange={(e) => change(e.target.value)}
      aria-label={`Launch week for ${appName}`}
      className="h-9 rounded-full bg-subtle px-3 text-sm font-medium"
    >
      {weeks.map((option) => (
        <option key={option} value={option}>
          {formatWeek(option)}
        </option>
      ))}
    </select>
  );
}
