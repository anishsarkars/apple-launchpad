import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createComment, getCommentsForApp } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { isUuid } from "@/lib/utils";
import { commentCreateSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await io();
  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const comments = await getCommentsForApp(id);
  return NextResponse.json({ comments });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to join the discussion." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const limited = await rateLimit(`comment:${user.id}`, 20, 600);
  if (limited) return limited;

  try {
    const body = await request.json().catch(() => null);
    const parsed = commentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid comment." },
        { status: 400 }
      );
    }

    const result = await createComment(
      user.id,
      id,
      parsed.data.body,
      parsed.data.parentId
    );
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ comment: result.comment }, { status: 201 });
  } catch (err) {
    console.error("[api/comments POST]", err);
    return NextResponse.json({ error: "Failed to post comment." }, { status: 500 });
  }
}
