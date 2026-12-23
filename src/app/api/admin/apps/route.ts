import { NextResponse } from "next/server";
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

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  return NextResponse.json({ apps: getAdminAllApps() });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body = await request.json();
  const { appId, action } = body as { appId: string; action: string };
  if (!appId) {
    return NextResponse.json({ error: "appId is required." }, { status: 400 });
  }

  if (action === "approve" || action === "reject" || action === "unpublish") {
    const decision =
      action === "approve"
        ? "approved"
        : action === "reject"
          ? "rejected"
          : "unpublished";
    const result = reviewAppSubmission(
      user.id,
      appId,
      decision,
      String(body.reviewerNotes || "")
    );
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "feature") {
    setAppFeatured(
      user.id,
      appId,
      Boolean(body.featured),
      String(body.editorialNote || "")
    );
    return NextResponse.json({ ok: true });
  }

  if (action === "hidden_gem") {
    setAppHiddenGem(appId, Boolean(body.isHiddenGem));
    return NextResponse.json({ ok: true });
  }

  if (action === "verify_metadata") {
    verifyAppMetadata(appId, {
      priceDisplay: body.priceDisplay,
      isPriceVerified: body.isPriceVerified,
      version: body.version,
      status: body.status,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const appId = searchParams.get("appId");
  if (!appId) {
    return NextResponse.json({ error: "appId is required." }, { status: 400 });
  }

  deleteAppByAdmin(appId);
  return NextResponse.json({ ok: true });
}
