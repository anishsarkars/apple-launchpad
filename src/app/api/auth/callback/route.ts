import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/utils";

/** Where Supabase email links and Apple sign-in return to. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNextPath(searchParams.get("next"));

  if (isSupabaseConfigured() && (await establishSession(searchParams))) {
    return NextResponse.redirect(new URL(next, origin));
  }

  const loginUrl = new URL("/auth/login", origin);
  loginUrl.searchParams.set("error", "link");
  loginUrl.searchParams.set("next", next);
  return NextResponse.redirect(loginUrl);
}

async function establishSession(params: URLSearchParams): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const code = params.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return !error;
  }
  // Email templates that use {{ .TokenHash }} work in any browser.
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    return !error;
  }
  return false;
}
