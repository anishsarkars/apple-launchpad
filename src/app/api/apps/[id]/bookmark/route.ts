import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { toggleBookmark } from "@/lib/db";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to bookmark applications." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const result = toggleBookmark(user.id, id);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(result);
}
