import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { toggleLaunchReminder } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { isUuid } from "@/lib/utils";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const limited = await rateLimit(`notify:${user.id}`, 120, 3600);
  if (limited) return limited;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const result = await toggleLaunchReminder(user.id, id);
  return NextResponse.json(result, { status: "error" in result ? 409 : 200 });
}
