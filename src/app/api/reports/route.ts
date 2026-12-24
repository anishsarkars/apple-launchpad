import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createReport } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { reportCreateSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit a report." },
      { status: 401 }
    );
  }

  const limited = await rateLimit(`report:${user.id}`, 10, 3600);
  if (limited) return limited;

  try {
    const parsed = reportCreateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report details." },
        { status: 400 }
      );
    }

    const result = await createReport(user.id, parsed.data);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (err) {
    console.error("[api/reports POST]", err);
    return NextResponse.json({ error: "Failed to submit report." }, { status: 500 });
  }
}
