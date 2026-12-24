import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createCollection, getCollections } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { collectionCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  await io();
  const user = await getCurrentUser();
  const { searchParams } = new URL(request.url);
  const onlyMine = searchParams.get("mine") === "1";

  const collections = await getCollections(user?.id, { onlyMine });
  return NextResponse.json({ collections });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to create collections." },
      { status: 401 }
    );
  }

  const limited = await rateLimit(`collection:${user.id}`, 20, 3600);
  if (limited) return limited;

  try {
    const body = await request.json().catch(() => null);
    const parsed = collectionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid collection." },
        { status: 400 }
      );
    }

    const collection = await createCollection(user, parsed.data);
    return NextResponse.json({ collection }, { status: 201 });
  } catch (err) {
    console.error("[api/collections POST]", err);
    return NextResponse.json(
      { error: "Unable to create collection." },
      { status: 500 }
    );
  }
}
