import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/config";

const SESSION_COOKIE_NAME = "launchpad_session";
const SIGNED_IN_PATHS = ["/admin", "/submissions"];

/**
 * Keeps the Supabase session fresh (pages cannot write cookies themselves) and
 * sends signed-out visitors to the login page early. Pages and API routes still
 * do the real permission checks.
 */
export async function proxy(request: NextRequest) {
  const { response, signedIn } = isSupabaseConfigured()
    ? await refreshSupabaseSession(request)
    : {
        response: NextResponse.next(),
        signedIn: request.cookies.has(SESSION_COOKIE_NAME),
      };

  const { pathname } = request.nextUrl;
  const needsSignIn = SIGNED_IN_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
  if (needsSignIn && !signedIn) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }
  return response;
}

async function refreshSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );
  const { data } = await supabase.auth.getClaims();
  return { response, signedIn: Boolean(data?.claims) };
}

export const config = {
  matcher: [
    // Pages only: API routes can refresh the session themselves.
    "/((?!api/|_next/|uploads/|.*\\.(?:ico|png|jpg|jpeg|webp|svg|txt|xml)$).*)",
  ],
};
