import { after, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { setLaunchWeek } from "@/lib/db";
import { isLaunchWeek } from "@/lib/launch";
import { runLaunchJobsAndNotify } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { isUuid } from "@/lib/utils";

const launchSchema = z.object({ week: z.string().refine(isLaunchWeek) });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const limited = await rateLimit(`launch:${user.id}`, 60, 3600);
  if (limited) return limited;

  const { id } = await context.params;
  const parsed = launchSchema.safeParse(await request.json().catch(() => null));
  if (!isUuid(id) || !parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const result = await setLaunchWeek(user, id, parsed.data.week);
  if ("error" in result) {
    return NextResponse.json(result, { status: 409 });
  }
  // An administrator can move a launch into the running week.
  if (user.role === "admin") after(runLaunchJobsAndNotify);
  return NextResponse.json(result);
}
