import { after, NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  deleteAppByAdmin,
  getAdminAllApps,
  reviewAppSubmission,
  setAppFeatured,
  setAppHiddenGem,
  verifyAppMetadata,
} from "@/lib/db";
import { emailSubmitterAboutReview } from "@/lib/notify";
import { isUuid } from "@/lib/utils";
import { adminAppActionSchema } from "@/lib/validation";

const DECISIONS = {
  approve: "approved",
  reject: "rejected",
  unpublish: "unpublished",
} as const;

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  return NextResponse.json({ apps: await getAdminAllApps() });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const parsed = adminAppActionSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }
  const input = parsed.data;

  switch (input.action) {
    case "feature":
      await setAppFeatured(
        user.id,
        input.appId,
        input.featured,
        input.editorialNote
      );
      break;
    case "hidden_gem":
      await setAppHiddenGem(input.appId, input.isHiddenGem);
      break;
    case "verify_metadata":
      await verifyAppMetadata(input.appId, input);
      break;
    default: {
      const decision = DECISIONS[input.action];
      const result = await reviewAppSubmission(
        user.id,
        input.appId,
        decision,
        input.reviewerNotes
      );
      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 404 });
      }
      after(() =>
        emailSubmitterAboutReview(input.appId, decision, input.reviewerNotes)
      );
    }
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const appId = searchParams.get("appId");
  if (!appId || !isUuid(appId)) {
    return NextResponse.json({ error: "appId is required." }, { status: 400 });
  }

  await deleteAppByAdmin(appId);
  return NextResponse.json({ ok: true });
}
