import "server-only";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";

/** Returns a 429 response once `key` is used more than `max` times per window. */
export async function rateLimit(
  key: string,
  max: number,
  windowSeconds: number
): Promise<NextResponse | null> {
  const db = await getDb();
  const row = await db.get<{ count: number }>(
    `INSERT INTO rate_limits AS r (key, count, resets_at)
     VALUES (?, 1, now() + ?::int * interval '1 second')
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN r.resets_at < now() THEN 1 ELSE r.count + 1 END,
       resets_at = CASE WHEN r.resets_at < now() THEN excluded.resets_at ELSE r.resets_at END
     RETURNING count`,
    [key, windowSeconds]
  );
  if (!row || row.count <= max) return null;
  return NextResponse.json(
    { error: "You're doing that too often. Please try again later." },
    { status: 429, headers: { "Retry-After": String(windowSeconds) } }
  );
}

export function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown"
  );
}
