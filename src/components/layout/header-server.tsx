import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications } from "@/lib/db";
import { Header } from "@/components/layout/header";

export async function HeaderServer() {
  await io();
  const user = await getCurrentUser();
  const notifications = user ? await getNotifications(user.id) : [];
  return <Header user={user} notifications={notifications} />;
}

export function HeaderSkeleton() {
  return <div className="h-14 border-b border-line" />;
}
