import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/config";
import { getDb } from "@/lib/db/client";
import { hashPassword, hashToken } from "@/lib/auth/crypto";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  try {
    if (isSupabaseConfigured()) {
      // The browser talks to Supabase Auth directly.
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const limited = await rateLimit(`auth:${clientIp(request)}`, 30, 600);
    if (limited) return limited;

    const body = await request.json().catch(() => null);
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid token and password (8+ chars) are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const updated = await db.run(
      `UPDATE auth.users
       SET encrypted_password = ?, reset_token_hash = NULL, reset_token_expires_at = NULL
       WHERE reset_token_hash = ? AND reset_token_expires_at > now()`,
      [hashPassword(parsed.data.password), hashToken(parsed.data.token)]
    );
    if (!updated) {
      return NextResponse.json(
        { error: "Reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[auth/reset]", err);
    return NextResponse.json(
      { error: "Unable to reset password." },
      { status: 500 }
    );
  }
}
