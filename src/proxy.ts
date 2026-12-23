import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "launchpad_session";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const usingSupabase =
    process.env.DATABASE_PROVIDER !== "local" &&
    Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

  // Optimistic session cookie check for protected routes (full RBAC enforced server-side)
  if (!usingSupabase) {
    const hasSession = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
    if (
      !hasSession &&
      (pathname.startsWith("/admin") || pathname.startsWith("/submissions"))
    ) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/submissions/:path*"],
};
