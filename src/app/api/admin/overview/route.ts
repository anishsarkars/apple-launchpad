import { NextResponse } from "next/server";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAdminOverview,
  getHomepageConfig,
  removeAllDemoDataByAdmin,
  updateHomepageConfig,
} from "@/lib/db";

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  return NextResponse.json({
    overview: getAdminOverview(),
    homepageConfig: getHomepageConfig(),
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body = await request.json();
  if (body.action === "remove_demo_data") {
    removeAllDemoDataByAdmin();
    return NextResponse.json({ ok: true });
  }

  if (body.homepageConfig) {
    updateHomepageConfig(body.homepageConfig);
    return NextResponse.json({ ok: true, homepageConfig: getHomepageConfig() });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
