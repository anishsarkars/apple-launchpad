import { NextResponse } from "next/server";
import { signInSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/config";
import {
  authenticateLocalCredentials,
  setLocalSessionCookie,
} from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    if (isSupabaseConfigured()) {
      // The browser talks to Supabase Auth directly.
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const limited = await rateLimit(`auth:${clientIp(request)}`, 30, 600);
    if (limited) return limited;

    const body = await request.json().catch(() => null);
    const parsed = signInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const result = await authenticateLocalCredentials(
      parsed.data.email,
      parsed.data.password
    );
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    await setLocalSessionCookie(result.user.id, result.user.role);
    return NextResponse.json({ user: result.user });
  } catch (err) {
    console.error("[auth/login]", err);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
