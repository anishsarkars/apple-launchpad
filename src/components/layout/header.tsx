"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Menu, Search, X } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";
import { SearchDialog } from "@/components/layout/search-dialog";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { NotificationItem, UserProfile } from "@/lib/types";
import { cn, formatRelativeDate } from "@/lib/utils";

const NAV = [
  { href: "/launches", label: "Launches" },
  { href: "/directory?platform=macos", label: "Mac" },
  { href: "/directory?platform=ios", label: "iOS" },
  { href: "/categories", label: "Categories" },
  { href: "/collections", label: "Collections" },
];

const ICON_BUTTON =
  "relative flex h-9 w-9 items-center justify-center rounded-full text-ink-dim hover:bg-hover hover:text-ink";
const MENU_ITEM = "block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-hover";

type Panel = "nav" | "notifications" | "account" | "search" | null;

export function Header({
  user,
  notifications,
}: {
  user: UserProfile | null;
  notifications: NotificationItem[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>(null);
  const [seen, setSeen] = useState(false);
  const hasUnread = !seen && notifications.some((n) => !n.isRead);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPanel((prev) => (prev === "search" ? null : "search"));
      } else if (e.key === "Escape") {
        setPanel(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const close = () => setPanel(null);
  const toggle = (next: Panel) =>
    setPanel((prev) => (prev === next ? null : next));

  function isActive(href: string) {
    const [path, query] = href.split("?");
    if (path === "/launches") return pathname.startsWith(path);
    if (pathname !== path) return false;
    return !query || searchParams.get("platform") === query.split("=")[1];
  }

  function openNotifications() {
    toggle("notifications");
    if (hasUnread) {
      setSeen(true);
      void fetch("/api/notifications", { method: "POST" }).catch(() => {});
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    close();
    router.push("/");
    router.refresh();
  }

  const accountLinks = user && (
    <>
      <Link href={`/u/${user.username}`} onClick={close} className={MENU_ITEM}>
        Profile
      </Link>
      <Link href="/submissions" onClick={close} className={MENU_ITEM}>
        My apps
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" onClick={close} className={MENU_ITEM}>
          Admin
        </Link>
      )}
      <button
        type="button"
        suppressHydrationWarning
        onClick={handleLogout}
        className={MENU_ITEM}
      >
        Sign out
      </button>
    </>
  );

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-shell/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-5 sm:px-6">
          <Link
            href="/"
            onClick={close}
            className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.02em]"
          >
            <LogoMark />
            Launchpad
          </Link>

          <nav aria-label="Main" className="hidden gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm hover:text-ink",
                  isActive(item.href)
                    ? "bg-subtle font-medium text-ink"
                    : "text-ink-muted"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setPanel("search")}
              aria-label="Search apps"
              className={ICON_BUTTON}
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </button>
            <ThemeToggle className={cn(ICON_BUTTON, "rounded-full")} />

            {user && (
              <div className="relative">
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={openNotifications}
                  aria-label="Notifications"
                  aria-expanded={panel === "notifications"}
                  className={ICON_BUTTON}
                >
                  <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  {hasUnread && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent" />
                  )}
                </button>
                {panel === "notifications" && (
                  <div className="absolute -right-12 top-11 max-h-96 w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-xl sm:right-0">
                    {notifications.length === 0 ? (
                      <p className="py-8 text-center text-sm text-ink-muted">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <Link
                          key={n.id}
                          href={n.linkUrl || "/"}
                          onClick={close}
                          className="block rounded-xl px-3 py-2.5 hover:bg-hover"
                        >
                          <p className="text-sm font-medium">{n.title}</p>
                          <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-muted">
                            {n.body}
                          </p>
                          <p className="mt-1 text-xs text-ink-faint">
                            {formatRelativeDate(n.createdAt)}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {user ? (
              <div className="relative hidden md:block">
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => toggle("account")}
                  aria-label="Account"
                  aria-expanded={panel === "account"}
                  className="mx-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-subtle text-xs font-semibold uppercase text-ink"
                >
                  {user.fullName.slice(0, 1)}
                </button>
                {panel === "account" && (
                  <div className="absolute right-0 top-10 w-48 rounded-2xl border border-line bg-surface p-1.5 shadow-xl">
                    <p className="truncate px-3 pb-1.5 pt-2 text-xs text-ink-faint">
                      @{user.username}
                    </p>
                    {accountLinks}
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth/login"
                className="hidden px-3 py-1.5 text-sm text-ink-dim hover:text-ink md:block"
              >
                Sign in
              </Link>
            )}

            <Link
              href="/submit"
              onClick={close}
              className="ml-1 hidden whitespace-nowrap rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-hover sm:block"
            >
              Launch your app
            </Link>
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => toggle("nav")}
              aria-label="Menu"
              aria-expanded={panel === "nav"}
              className={cn(ICON_BUTTON, "md:hidden")}
            >
              {panel === "nav" ? (
                <X className="h-5 w-5" strokeWidth={1.8} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        {panel === "nav" && (
          <nav aria-label="Menu" className="border-t border-line p-3 md:hidden">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                className={MENU_ITEM}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/submit"
              onClick={close}
              className={cn(MENU_ITEM, "text-accent-text sm:hidden")}
            >
              Launch your app
            </Link>
            <div className="my-2 border-t border-line" />
            {accountLinks || (
              <Link href="/auth/login" onClick={close} className={MENU_ITEM}>
                Sign in
              </Link>
            )}
          </nav>
        )}
      </header>

      {/* Outside the header: its blur would confine fixed children to it. */}
      {panel && panel !== "search" && (
        <div className="fixed inset-0 z-30" onClick={close} />
      )}
      {panel === "search" && <SearchDialog onClose={close} />}
    </>
  );
}
