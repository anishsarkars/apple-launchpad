import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getAdminReports, resolveReportByAdmin } from "@/lib/db";

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }
  return NextResponse.json({ reports: getAdminReports() });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body = await request.json();
  if (!body.reportId || !body.status) {
    return NextResponse.json(
      { error: "reportId and status are required." },
      { status: 400 }
    );
  }

  const result = resolveReportByAdmin(user.id, body.reportId, {
    status: body.status,
    resolutionNote: body.resolutionNote,
    removeTarget: Boolean(body.removeTarget),
  });
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
