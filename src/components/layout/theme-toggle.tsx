"use client";

import { useLayoutEffect } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function resolveTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage can be blocked; fall back to the system setting.
  }
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

export function ThemeToggle({ className }: { className?: string }) {
  useLayoutEffect(() => {
    const sync = () => applyTheme(resolveTheme());
    // Strict Mode's dev remount resets <html> attributes, so apply it again.
    sync();
    const media = window.matchMedia(DARK_QUERY);
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function toggle() {
    const next: Theme =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "light"
        : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // The choice still applies to this page.
    }
  }

  // Both icons render and CSS picks one, so server and client markup match.
  return (
    <button
      type="button"
      suppressHydrationWarning
      data-theme-toggle
      onClick={toggle}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg transition-colors",
        className
      )}
    >
      <Moon className="h-4 w-4 dark:hidden" strokeWidth={1.8} />
      <Sun className="hidden h-4 w-4 dark:block" strokeWidth={1.8} />
    </button>
  );
}
