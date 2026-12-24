import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { updateDeveloperProfile } from "@/lib/db";
import { isUuid } from "@/lib/utils";
import { assetOrUrlSchema, safeUrlSchema } from "@/lib/validation";

const devUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  websiteUrl: safeUrlSchema.optional().or(z.literal("")),
  twitterUrl: safeUrlSchema.optional().or(z.literal("")),
  githubUrl: safeUrlSchema.optional().or(z.literal("")),
  avatarUrl: assetOrUrlSchema.optional().or(z.literal("")),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const parsed = devUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid developer fields." },
      { status: 400 }
    );
  }

  const result = await updateDeveloperProfile(user, id, parsed.data);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 403 });
  }
  return NextResponse.json(result);
}
