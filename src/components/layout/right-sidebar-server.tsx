import { io } from "next/cache";
import { getRightSidebarData } from "@/lib/db";
import { RightSidebar } from "@/components/layout/right-sidebar";

export async function RightSidebarServer() {
  await io();
  const data = await getRightSidebarData();
  return <RightSidebar data={data} />;
}

export function RightSidebarSkeleton() {
  return (
    <aside className="hidden xl:block w-[290px] shrink-0 border-l border-line px-6 py-10">
      <div className="space-y-6">
        <div className="h-5 w-32 rounded bg-subtle" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 rounded-xl bg-subtle" />
        ))}
      </div>
    </aside>
  );
}
