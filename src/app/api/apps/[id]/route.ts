import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { updateAppDetails } from "@/lib/db";
import { appUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = appUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid fields." },
        { status: 400 }
      );
    }

    const result = updateAppDetails(user, id, parsed.data);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 403 });
    }
    return NextResponse.json({ app: result.app });
  } catch (err) {
    console.error("[api/apps/[id] PATCH]", err);
    return NextResponse.json({ error: "Failed to update app." }, { status: 500 });
  }
}
