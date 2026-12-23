import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications, markNotificationsRead } from "@/lib/db";

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ notifications: [] });
  }
  return NextResponse.json({ notifications: getNotifications(user.id) });
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  markNotificationsRead(user.id);
  return NextResponse.json({ ok: true });
}
