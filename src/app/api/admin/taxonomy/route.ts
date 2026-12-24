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
import { isUuid } from "@/lib/utils";
import { adminCategoryUpdateSchema, adminTaxonomyCreateSchema } from "@/lib/validation";

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  return NextResponse.json({ categories: await getCategories(), tags: await getTags() });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const parsed = adminTaxonomyCreateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }

  const { kind, name, description } = parsed.data;
  const result =
    kind === "category"
      ? await createCategoryByAdmin({ name, description })
      : await createTagByAdmin(name);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json(result, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  const parsed = adminCategoryUpdateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }
  const { id, ...changes } = parsed.data;
  await updateCategoryByAdmin(id, changes);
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
  if (!id || !isUuid(id)) return NextResponse.json({ error: "id is required." }, { status: 400 });

  if (kind === "tag") {
    await deleteTagByAdmin(id);
    return NextResponse.json({ ok: true });
  }

  const result = await deleteCategoryByAdmin(id);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
