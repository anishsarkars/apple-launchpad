import { NextResponse } from "next/server";
import { z } from "zod";
import { getSqliteDb } from "@/lib/db/sqlite";
import { hashPassword, hashToken } from "@/lib/auth/crypto";

const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid token and password (8+ chars) are required." },
        { status: 400 }
      );
    }

    const db = getSqliteDb();
    const tokenHash = hashToken(parsed.data.token);
    const user = db
      .prepare(
        "SELECT id, reset_token_expires_at FROM users WHERE reset_token_hash = ?"
      )
      .get(tokenHash) as
      | { id: string; reset_token_expires_at: string | null }
      | undefined;

    if (
      !user ||
      !user.reset_token_expires_at ||
      Date.now() > new Date(user.reset_token_expires_at).getTime()
    ) {
      return NextResponse.json(
        { error: "Reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    db.prepare(
      `UPDATE users SET
        password_hash = ?,
        reset_token_hash = NULL,
        reset_token_expires_at = NULL,
        updated_at = ?
       WHERE id = ?`
    ).run(
      hashPassword(parsed.data.password),
      new Date().toISOString(),
      user.id
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[auth/reset]", err);
    return NextResponse.json(
      { error: "Unable to reset password." },
      { status: 500 }
    );
  }
}
