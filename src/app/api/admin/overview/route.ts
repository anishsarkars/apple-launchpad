import { NextResponse } from "next/server";
import { io } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAdminOverview,
  getHomepageConfig,
  removeAllDemoDataByAdmin,
  updateHomepageConfig,
} from "@/lib/db";

const homepageConfigSchema = z.object({
    showFeatured: z.boolean(),
    showTrending: z.boolean(),
    showPopularMac: z.boolean(),
    showPopularMobile: z.boolean(),
    showRecentlyAdded: z.boolean(),
    showHiddenGems: z.boolean(),
    showCollections: z.boolean(),
  });

export async function GET() {
  await io();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  return NextResponse.json({
    overview: await getAdminOverview(),
    homepageConfig: await getHomepageConfig(),
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (body?.action === "remove_demo_data") {
    await removeAllDemoDataByAdmin();
    return NextResponse.json({ ok: true });
  }

  const config = homepageConfigSchema.safeParse(body?.homepageConfig);
  if (config.success) {
    await updateHomepageConfig(config.data);
    return NextResponse.json({ ok: true, homepageConfig: await getHomepageConfig() });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
