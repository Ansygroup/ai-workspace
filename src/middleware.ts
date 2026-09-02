/**
 * Auth gate: routes under /app and /admin require a signed-in user.
 * - If Supabase is configured: redirect to /login if not signed in.
 * - If Supabase is NOT configured: send protected routes to /setup-required
 *   so the demo never accidentally exposes a "logged-in" view with no real auth.
 *
 * The /login, /signup, /auth/callback routes are public.
 */
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";

const PUBLIC_PATHS = [
  "/",
  "/pricing",
  "/login",
  "/signup",
  "/auth",
  "/setup-required",
  "/api/auth",
  "/api/stripe/webhook",
  "/api/health",
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }
  if (!pathname.startsWith("/app") && !pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  if (!isSupabaseConfigured) {
    const url = req.nextUrl.clone();
    url.pathname = "/setup-required";
    url.search = "";
    return NextResponse.redirect(url);
  }

  const { getSupabaseServer } = await import("@/lib/supabase/server");
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase!.auth.getUser();
  if (!user) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Admin gate
  if (pathname.startsWith("/admin")) {
    const { isAdminEmail } = await import("@/lib/env");
    if (!isAdminEmail(user.email ?? null)) {
      const url = req.nextUrl.clone();
      url.pathname = "/app";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
