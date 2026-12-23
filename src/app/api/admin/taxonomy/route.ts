import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  createCategoryByAdmin,
  createTagByAdmin,
  deleteCategoryByAdmin,
  deleteTagByAdmin,
  getCategories,
  getTags,
  updateCategoryByAdmin,
} from "@/lib/db";

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  return NextResponse.json({ categories: getCategories(), tags: getTags() });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body = await request.json();
  if (body.kind === "category") {
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }
    const created = createCategoryByAdmin({
      name: body.name,
      description: body.description,
    });
    return NextResponse.json(created, { status: 201 });
  }

  if (body.kind === "tag") {
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Tag name is required." }, { status: 400 });
    }
    createTagByAdmin(body.name);
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid kind." }, { status: 400 });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  const body = await request.json();
  if (!body.id || !body.name?.trim()) {
    return NextResponse.json({ error: "id and name are required." }, { status: 400 });
  }
  updateCategoryByAdmin(body.id, { name: body.name, description: body.description });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  if (kind === "tag") {
    deleteTagByAdmin(id);
    return NextResponse.json({ ok: true });
  }

  const result = deleteCategoryByAdmin(id);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
