import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/config";
import { getDb } from "@/lib/db/client";
import { sendEmail } from "@/lib/email";
import { generateOpaqueToken, hashToken } from "@/lib/auth/crypto";
import { getSiteUrl } from "@/lib/utils";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const recoverSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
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
    const parsed = recoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const token = generateOpaqueToken();
    const found = await db.run(
      `UPDATE auth.users
       SET reset_token_hash = ?, reset_token_expires_at = now() + interval '30 minutes'
       WHERE lower(email) = lower(?)`,
      [hashToken(token), parsed.data.email]
    );
    if (found) {
      const url = `${getSiteUrl()}/auth/reset-password?token=${token}`;
      if (process.env.NODE_ENV !== "production") {
        console.info(`[password reset] ${url}`);
      }
      await sendEmail({
        to: [parsed.data.email],
        subject: "Reset your Launchpad password",
        text: `Reset your password here: ${url}\n\nThis link expires in 30 minutes.`,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[auth/recover]", err);
    return NextResponse.json(
      { error: "Unable to process password recovery." },
      { status: 500 }
    );
  }
}
