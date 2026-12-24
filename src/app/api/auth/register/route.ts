import { NextResponse } from "next/server";
import { signUpSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/config";
import { registerLocalUser, setLocalSessionCookie } from "@/lib/auth/session";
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
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const result = await registerLocalUser(parsed.data);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    await setLocalSessionCookie(result.user.id, result.user.role);
    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch (err) {
    console.error("[auth/register]", err);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
