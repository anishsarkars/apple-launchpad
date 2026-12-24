import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "live", href: "/launches", label: "This week" },
  { id: "upcoming", href: "/launches/upcoming", label: "Coming up" },
] as const;

export function LaunchTabs({
  active,
}: {
  active?: (typeof TABS)[number]["id"];
}) {
  return (
    <nav aria-label="Launches" className="inline-flex rounded-full bg-faint p-1">
      {TABS.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === active ? "page" : undefined}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm",
            tab.id === active
              ? "bg-surface font-medium text-ink shadow-sm"
              : "text-ink-muted hover:text-ink"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
