import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { toggleBookmark } from "@/lib/db";
import { isUuid } from "@/lib/utils";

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
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const result = await toggleBookmark(user.id, id);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(result);
}
