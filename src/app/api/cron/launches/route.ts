import { connection, NextResponse } from "next/server";
import { runLaunchJobsAndNotify } from "@/lib/notify";

/**
 * Vercel calls this once a day (see vercel.json). Calling it more often changes
 * nothing, so CRON_SECRET is optional.
 */
export async function GET(request: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }
  await runLaunchJobsAndNotify();
  return NextResponse.json({ ok: true });
}
