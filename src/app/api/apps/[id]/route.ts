import { after, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { mustPayToList } from "@/lib/billing/dodo";
import { updateAppDetails } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { isUuid } from "@/lib/utils";
import { emailAdminsAboutSubmission } from "@/lib/notify";
import { appUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const limited = await rateLimit(`edit:${user.id}`, 60, 3600);
  if (limited) return limited;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  try {
    const body = await request.json().catch(() => null);
    const parsed = appUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid fields." },
        { status: 400 }
      );
    }

    const result = await updateAppDetails(
      user,
      id,
      parsed.data,
      mustPayToList(user)
    );
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 403 });
    }
    if (result.resubmitted) {
      after(() => emailAdminsAboutSubmission(result.app.name));
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/apps/[id] PATCH]", err);
    return NextResponse.json({ error: "Failed to update app." }, { status: 500 });
  }
}
