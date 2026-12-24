import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, unreadCount: 0 });
  }
  const notifications = await getNotifications(user.id);
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return NextResponse.json({ user, unreadCount });
}
