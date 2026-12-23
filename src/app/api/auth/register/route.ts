import { NextResponse } from "next/server";
import { signUpSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { registerLocalUser, setLocalSessionCookie } from "@/lib/auth/session";
import { getSiteUrl } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${getSiteUrl()}/api/auth/callback`,
          data: {
            full_name: parsed.data.fullName,
            username: parsed.data.username,
          },
        },
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, requiresEmailVerification: true });
    }

    const result = registerLocalUser(parsed.data);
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
