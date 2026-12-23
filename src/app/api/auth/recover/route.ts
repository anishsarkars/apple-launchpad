import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSqliteDb } from "@/lib/db/sqlite";
import { generateOpaqueToken, hashToken } from "@/lib/auth/crypto";
import { getSiteUrl } from "@/lib/utils";

const recoverSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = recoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        parsed.data.email,
        { redirectTo: `${getSiteUrl()}/auth/reset-password` }
      );
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({
        ok: true,
        message: "If an account exists, a password recovery email has been sent.",
      });
    }

    const db = getSqliteDb();
    const user = db
      .prepare("SELECT id FROM users WHERE lower(email) = lower(?)")
      .get(parsed.data.email) as { id: string } | undefined;

    if (user) {
      const token = generateOpaqueToken();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 30).toISOString();
      db.prepare(
        "UPDATE users SET reset_token_hash = ?, reset_token_expires_at = ? WHERE id = ?"
      ).run(hashToken(token), expiresAt, user.id);

      const hasMailTransport = Boolean(process.env.RESEND_API_KEY);
      if (hasMailTransport) {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.NOTIFICATION_FROM_EMAIL || "noreply@example.com",
            to: parsed.data.email,
            subject: "Reset your Launchpad password",
            text: `Reset your password here: ${getSiteUrl()}/auth/reset-password?token=${token}`,
          }),
        });
      } else {
        console.info(
          `[Launchpad Password Reset] Email transport not configured (RESEND_API_KEY missing). Local reset URL: ${getSiteUrl()}/auth/reset-password?token=${token}`
        );
      }
    }

    return NextResponse.json({
      ok: true,
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
      message: process.env.RESEND_API_KEY
        ? "If an account exists, a password recovery email has been sent."
        : "Password recovery token generated, but outbound email requires RESEND_API_KEY or Supabase Auth. Check server logs in local development.",
    });
  } catch (err) {
    console.error("[auth/recover]", err);
    return NextResponse.json(
      { error: "Unable to process password recovery." },
      { status: 500 }
    );
  }
}
