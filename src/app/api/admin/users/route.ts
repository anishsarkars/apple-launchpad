import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getAdminUsers, updateUserByAdmin } from "@/lib/db";
import { adminUserUpdateSchema } from "@/lib/validation";

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  return NextResponse.json({ users: await getAdminUsers() });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const parsed = adminUserUpdateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }

  const { userId, ...changes } = parsed.data;
  const result = await updateUserByAdmin(user.id, userId, changes);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
