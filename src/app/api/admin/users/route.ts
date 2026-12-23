import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getAdminUsers, updateUserByAdmin } from "@/lib/db";

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  return NextResponse.json({ users: getAdminUsers() });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body = await request.json();
  if (!body.userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }

  const result = updateUserByAdmin(user.id, body.userId, {
    role: body.role,
    status: body.status,
  });
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
