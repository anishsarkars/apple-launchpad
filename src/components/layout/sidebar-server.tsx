import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getCategories, getNotifications, getSidebarCounts } from "@/lib/db";
import { Sidebar } from "@/components/layout/sidebar";

export async function SidebarServer() {
  await io();
  const user = await getCurrentUser();
  const categories = await getCategories();
  const counts = await getSidebarCounts();
  const notifications = user ? await getNotifications(user.id) : [];

  return (
    <Sidebar
      user={user}
      categories={categories}
      counts={counts}
      notifications={notifications}
    />
  );
}

export function SidebarSkeleton() {
  return (
    <aside className="hidden md:block w-[236px] shrink-0 px-2 py-2.5">
      <div className="space-y-4">
        <div className="h-7 w-28 rounded-lg bg-skeleton" />
        <div className="h-9 w-full rounded-lg bg-surface border border-line" />
        <div className="space-y-2 pt-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-8 w-full rounded-lg bg-skeleton-soft" />
          ))}
        </div>
      </div>
    </aside>
  );
}
