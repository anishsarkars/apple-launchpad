import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createComment, getCommentsForApp } from "@/lib/db";
import { commentCreateSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await io();
  const { id } = await context.params;
  const comments = getCommentsForApp(id);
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
  try {
    const body = await request.json();
    const parsed = commentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid comment." },
        { status: 400 }
      );
    }

    const result = createComment(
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
