import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Maintenance mode ─────────────────────────────────────
  // Reads the flag at request time — no baking issues.
  // To enable:  set MAINTENANCE_MODE=true  in .env.local (or Vercel env vars)
  // To disable: set MAINTENANCE_MODE=false (or remove it entirely)
  // Exempt: /maintenance itself, /admin, and static assets.
  const rawFlag = process.env.MAINTENANCE_MODE ?? process.env.NEXT_PUBLIC_MAINTENANCE_MODE ?? "false";
  const maintenanceMode = rawFlag.trim() === "true";
  const isMaintenancePage = pathname === "/maintenance";
  const isStaticAsset = pathname.startsWith("/_next") || pathname.startsWith("/favicon") || pathname.startsWith("/icons") || pathname.startsWith("/manifest");
  const isAdminRoute2 = pathname.startsWith("/admin");

  if (maintenanceMode && !isMaintenancePage && !isStaticAsset && !isAdminRoute2) {
    const maintenanceUrl = request.nextUrl.clone();
    maintenanceUrl.pathname = "/maintenance";
    return NextResponse.redirect(maintenanceUrl);
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  // ── Auth session refresh ─────────────────────────────────
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              secure: process.env.NODE_ENV === "production",
              sameSite: "lax",
            })
          );
        },
      },
    }
  );

  // Refresh session — required for Server Components to see updated auth state
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // ── Route protection ─────────────────────────────────────
  const protectedRoutes = [
    "/dashboard",
    "/settings",
    "/onboarding",
    "/race",
    "/games",
    "/learn",
    "/leaderboard",
    "/path",
  ];
  const authRoutes = ["/login", "/signup"];
  // Admin routes handle their own session-cookie auth — skip Supabase checks for them
  const isAdminRoute = pathname.startsWith("/admin");
  const isAuthDisabled = process.env.NEXT_PUBLIC_DISABLE_AUTH !== "false" && process.env.DISABLE_AUTH !== "false";

  if (
    !isAdminRoute &&
    !isAuthDisabled &&
    !user &&
    protectedRoutes.some((route) => pathname.startsWith(route))
  ) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!isAdminRoute && (user || isAuthDisabled) && authRoutes.some((route) => pathname.startsWith(route))) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    return NextResponse.redirect(dashboardUrl);
  }

  // ── Security Headers ─────────────────────────────────────
  const cspHeader = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.groq.com https://api.mistral.ai https://api.tavily.com",
    "media-src 'self' https://res.cloudinary.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");

  supabaseResponse.headers.set("Content-Security-Policy", cspHeader);
  supabaseResponse.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );
  supabaseResponse.headers.set("X-Content-Type-Options", "nosniff");
  supabaseResponse.headers.set("X-Frame-Options", "DENY");
  supabaseResponse.headers.set(
    "Referrer-Policy",
    "strict-origin-when-cross-origin"
  );
  supabaseResponse.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(self), geolocation=()"
  );
  supabaseResponse.headers.set("X-DNS-Prefetch-Control", "on");

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|robots.txt|icons/).*)",
  ],
};

// Next.js 16 resolves the proxy adapter via the default export.
// Without this, the internal runner throws "adapterFn is not a function".
export default proxy;
