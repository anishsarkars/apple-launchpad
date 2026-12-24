import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { updateOwnProfile } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile details." },
        { status: 400 }
      );
    }

    const result = await updateOwnProfile(user.id, parsed.data);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/profile PATCH]", err);
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
    );
  }
}
