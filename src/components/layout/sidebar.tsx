"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Clock,
  Flame,
  FolderHeart,
  Laptop,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Tag as TagIcon,
  User as UserIcon,
  X,
} from "lucide-react";
import type { Category, NotificationItem, UserProfile } from "@/lib/types";
import { cn, formatRelativeDate } from "@/lib/utils";

interface SidebarProps {
  user: UserProfile | null;
  categories: Category[];
  counts: { totalApps: number; freeApps: number; featuredApps: number };
  notifications?: NotificationItem[];
}

interface SearchPreview {
  apps: Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    icon_url: string;
    category_name: string;
  }>;
  categories: Array<{ id: string; slug: string; name: string }>;
  developers: Array<{ id: string; slug: string; name: string }>;
}

export function Sidebar({
  user,
  categories,
  counts,
  notifications = [],
}: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchPreview | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(
    notifications.filter((n) => !n.isRead).length
  );

  // Cmd+K / Ctrl+K global shortcut
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!searchOpen || !q) return;
    const t = setTimeout(async () => {
      const res = await fetch(
        `/api/search?mode=autocomplete&q=${encodeURIComponent(q)}`
      );
      if (res.ok) setSearchResults(await res.json());
    }, 150);
    return () => clearTimeout(t);
  }, [searchOpen, searchQuery]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  async function handleOpenNotifications() {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadCount > 0) {
      setUnreadCount(0);
      await fetch("/api/notifications", { method: "POST" });
    }
  }

  const currentSort = searchParams.get("sort");
  const currentPricing = searchParams.get("pricing");
  const currentPlatform = searchParams.get("platform");
  const currentCategory = searchParams.get("category");

  const topCategories = categories.slice(0, 5);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-5">
        {/* Brand */}
        <div className="flex items-center justify-between px-1">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 text-[#111111]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#111111] text-white">
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 12V4L8 8.5L13 4V12"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em]">
              Launchpad
            </span>
          </Link>

          {user && (
            <div className="relative">
              <button
                type="button"
                suppressHydrationWarning
                onClick={handleOpenNotifications}
                aria-label="Notifications"
                className="relative flex h-7 w-7 items-center justify-center rounded-lg text-[#71717A] hover:bg-white hover:text-[#111111]"
              >
                <Bell className="h-4 w-4" strokeWidth={1.8} />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#111111]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute left-0 top-9 z-50 w-72 rounded-xl border border-[#E4E4E7] bg-white p-2 shadow-lg">
                  <div className="flex items-center justify-between border-b border-[#F4F4F5] px-2.5 py-1.5">
                    <span className="text-xs font-semibold text-[#111111]">
                      Notifications
                    </span>
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#71717A]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-[#F4F4F5]">
                    {notifications.length === 0 ? (
                      <p className="py-5 text-center text-xs text-[#71717A]">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <Link
                          key={n.id}
                          href={n.linkUrl || "/"}
                          onClick={() => {
                            setNotifOpen(false);
                            setMobileOpen(false);
                          }}
                          className="block rounded-lg px-2.5 py-2 hover:bg-[#F7F7F7]"
                        >
                          <p className="text-xs font-medium text-[#111111]">
                            {n.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#71717A] line-clamp-2">
                            {n.body}
                          </p>
                          <p className="mt-1 text-[10px] text-[#A1A1AA]">
                            {formatRelativeDate(n.createdAt)}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Search Trigger */}
        <button
          type="button"
          suppressHydrationWarning
          onClick={() => {
            setSearchOpen(true);
            setMobileOpen(false);
          }}
          className="flex h-9 w-full items-center justify-between rounded-lg border border-[#E4E4E7] bg-white px-3 text-[13px] text-[#71717A] shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors hover:border-[#D4D4D8] hover:text-[#111111]"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={1.8} />
            <span>Search apps</span>
          </span>
          <kbd className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-1.5 py-0.5 font-sans text-[10.5px] font-medium text-[#71717A]">
            ⌘K
          </kbd>
        </button>

        {/* DISCOVER */}
        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#A1A1AA]">
            Discover
          </p>

          <SidebarLink
            href="/"
            active={pathname === "/"}
            onClick={() => setMobileOpen(false)}
            icon={<Flame className="h-4 w-4" strokeWidth={1.8} />}
            label="Featured"
          />
          <SidebarLink
            href="/directory?sort=recent"
            active={pathname === "/directory" && currentSort === "recent"}
            onClick={() => setMobileOpen(false)}
            icon={<Clock className="h-4 w-4" strokeWidth={1.8} />}
            label="Latest"
          />
          <SidebarLink
            href="/directory?pricing=free"
            active={pathname === "/directory" && currentPricing === "free"}
            onClick={() => setMobileOpen(false)}
            icon={<TagIcon className="h-4 w-4" strokeWidth={1.8} />}
            label="Free"
            count={counts.freeApps}
          />
          <SidebarLink
            href="/directory?sort=trending"
            active={pathname === "/directory" && currentSort === "trending"}
            onClick={() => setMobileOpen(false)}
            icon={<CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />}
            label="Trending"
            count={counts.featuredApps}
          />
          <SidebarLink
            href="/directory?platform=macos"
            active={pathname === "/directory" && currentPlatform === "macos"}
            onClick={() => setMobileOpen(false)}
            icon={<Laptop className="h-4 w-4" strokeWidth={1.8} />}
            label="macOS"
          />
          <SidebarLink
            href="/directory?platform=mobile"
            active={pathname === "/directory" && currentPlatform === "mobile"}
            onClick={() => setMobileOpen(false)}
            icon={<Smartphone className="h-4 w-4" strokeWidth={1.8} />}
            label="iPhone & iPad"
          />
        </div>

        {/* CATEGORIES */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2.5 pb-1">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#A1A1AA]">
              Categories
            </span>
            <Link
              href="/categories"
              onClick={() => setMobileOpen(false)}
              className="text-[11px] font-medium text-[#71717A] hover:text-[#111111]"
            >
              View all
            </Link>
          </div>

          {topCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/directory?category=${cat.slug}`}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                pathname === "/directory" && currentCategory === cat.slug
                  ? "border border-[#E4E4E7] bg-white font-medium text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  : "text-[#52525B] hover:bg-white/70 hover:text-[#111111]"
              )}
            >
              <span className="truncate">{cat.name}</span>
              <span className="text-[11.5px] text-[#A1A1AA] tabular-nums">
                {cat.appCount ?? 0}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom section: Explore card + Submit CTA + Account */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <p className="px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#A1A1AA]">
            Explore
          </p>
          <Link
            href="/collections"
            onClick={() => setMobileOpen(false)}
            className="flex items-start gap-2.5 rounded-xl border border-[#E4E4E7] bg-white p-3 transition-colors hover:border-[#D4D4D8]"
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]">
              <FolderHeart className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[12.5px] font-semibold text-[#111111]">
                  Collections
                </p>
                <ArrowUpRight className="h-3 w-3 text-[#A1A1AA]" />
              </div>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#71717A]">
                Curated Apple app lists by makers & editors
              </p>
            </div>
          </Link>
        </div>

        <Link
          href="/submit"
          onClick={() => setMobileOpen(false)}
          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#111111] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#27272A]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span>Submit an app</span>
        </Link>

        {/* User / Auth row */}
        <div className="border-t border-[#E4E4E7] pt-3">
          {user ? (
            <div className="space-y-1">
              <Link
                href={`/u/${user.username}`}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-[#111111] hover:bg-white"
              >
                <span className="flex items-center gap-2 truncate">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[10px] font-semibold text-white uppercase">
                    {user.fullName.slice(0, 1)}
                  </span>
                  <span className="truncate">@{user.username}</span>
                </span>
              </Link>
              <div className="flex items-center justify-between px-2 text-[11.5px] text-[#71717A]">
                <Link
                  href="/submissions"
                  onClick={() => setMobileOpen(false)}
                  className="hover:text-[#111111]"
                >
                  Submissions
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center gap-1 font-medium text-[#111111] hover:underline"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Admin
                  </Link>
                )}
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 hover:text-[#111111]"
                >
                  <LogOut className="h-3 w-3" />
                  Out
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/auth/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#52525B] hover:bg-white hover:text-[#111111]"
            >
              <span className="flex items-center gap-2">
                <UserIcon className="h-3.5 w-3.5" />
                <span>Sign in</span>
              </span>
              <span className="text-[11px] text-[#A1A1AA]">Account</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[#EBEBEB] bg-[#F7F7F7]/95 px-4 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2 text-[#111111]">
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#111111] text-white">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path
                d="M3 12V4L8 8.5L13 4V12"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.02em]">
            Launchpad
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setSearchOpen(true)}
            aria-label="Search apps"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#111111]"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Open menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#111111]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 overflow-y-auto bg-[#F7F7F7] p-4 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:block w-[236px] shrink-0">
        <div className="sticky top-2.5 h-[calc(100vh-1.25rem)] overflow-y-auto no-scrollbar px-2 py-2.5">
          {sidebarContent}
        </div>
      </aside>

      {/* Command+K Search Modal */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search apps"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-20 backdrop-blur-[1px]"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchOpen(false);
                router.push(
                  searchQuery.trim()
                    ? `/directory?q=${encodeURIComponent(searchQuery.trim())}`
                    : "/directory"
                );
              }}
              className="flex items-center border-b border-[#EBEBEB] px-4"
            >
              <Search className="h-4 w-4 text-[#A1A1AA]" />
              <input
                type="search"
                suppressHydrationWarning
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (!val.trim()) setSearchResults(null);
                }}
                placeholder="Search apps, categories, or developers..."
                className="h-12 flex-1 bg-transparent px-3 text-sm text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
              />
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setSearchOpen(false)}
                className="rounded border border-[#E4E4E7] px-1.5 py-0.5 text-[11px] text-[#71717A]"
              >
                ESC
              </button>
            </form>

            <div className="max-h-80 overflow-y-auto p-2">
              {!searchQuery.trim() ? (
                <div className="space-y-1 p-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                    Quick links
                  </p>
                  <Link
                    href="/directory"
                    onClick={() => setSearchOpen(false)}
                    className="block rounded-lg px-2.5 py-2 text-xs font-medium text-[#111111] hover:bg-[#F7F7F7]"
                  >
                    Browse all apps →
                  </Link>
                  <Link
                    href="/directory?platform=macos"
                    onClick={() => setSearchOpen(false)}
                    className="block rounded-lg px-2.5 py-2 text-xs font-medium text-[#111111] hover:bg-[#F7F7F7]"
                  >
                    macOS apps →
                  </Link>
                  <Link
                    href="/directory?platform=mobile"
                    onClick={() => setSearchOpen(false)}
                    className="block rounded-lg px-2.5 py-2 text-xs font-medium text-[#111111] hover:bg-[#F7F7F7]"
                  >
                    iPhone & iPad apps →
                  </Link>
                </div>
              ) : searchResults && searchResults.apps.length > 0 ? (
                <div className="space-y-0.5">
                  {searchResults.apps.map((app) => (
                    <Link
                      key={app.id}
                      href={`/apps/${app.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-[#F7F7F7]"
                    >
                      <img
                        src={app.icon_url}
                        alt={app.name}
                        className="h-8 w-8 rounded-lg border border-[#EBEBEB]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-[#111111] truncate">
                          {app.name}
                        </p>
                        <p className="text-[11.5px] text-[#71717A] truncate">
                          {app.tagline}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#A1A1AA]">
                        {app.category_name}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-[#71717A]">
                  No matches for &ldquo;{searchQuery.trim()}&rdquo;
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SidebarLink({
  href,
  active,
  icon,
  label,
  count,
  onClick,
}: {
  href: string;
  active: boolean;
  icon: React.ReactNode;
  label: string;
  count?: number;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
        active
          ? "border border-[#E4E4E7] bg-white font-semibold text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          : "text-[#52525B] hover:bg-white/70 hover:text-[#111111]"
      )}
    >
      <span className="flex items-center gap-2.5">
        <span className={active ? "text-[#111111]" : "text-[#71717A]"}>
          {icon}
        </span>
        <span>{label}</span>
      </span>
      {typeof count === "number" && (
        <span className="text-[11.5px] text-[#A1A1AA] tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
}
