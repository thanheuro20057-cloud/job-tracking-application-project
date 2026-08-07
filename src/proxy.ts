import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { readSupabaseEnv } from "@/lib/env";

const PROTECTED_PREFIXES = ["/dashboard", "/applications", "/analytics", "/settings"];
const AUTH_PAGES = ["/login", "/signup", "/password-reset"];

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Request proxy (Next.js 16's renamed middleware).
 *
 * Hard rule: this function must NEVER throw. It runs ahead of every request, so
 * an exception here returns 500 for the entire site — static pages, API routes
 * and all — which the browser reports as "NetworkError when attempting to fetch
 * resource". Every failure path below degrades to `NextResponse.next()` and
 * lets the destination handle auth itself.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // API routes authenticate themselves and must always answer with JSON.
  // Running auth here as well would double every request's latency and let a
  // proxy-level failure turn a clean 401 into an unparseable HTML 500.
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const env = readSupabaseEnv();

  // Misconfigured: send humans to a page that explains exactly what to fix
  // instead of crashing. /setup itself stays reachable.
  if (!env.ok) {
    if (pathname === "/setup" || pathname.startsWith("/_next")) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = "/setup";
    url.search = "";
    return NextResponse.rewrite(url);
  }

  let supabaseResponse = NextResponse.next({ request });

  try {
    const supabase = createServerClient(env.url, env.anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (isProtectedPath(pathname) && !user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      // Preserve intent so login can bounce the user back where they were.
      if (pathname !== "/dashboard") {
        url.searchParams.set("next", pathname);
      }
      return NextResponse.redirect(url);
    }

    if (AUTH_PAGES.includes(pathname) && user) {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }

    return supabaseResponse;
  } catch (error) {
    // Supabase unreachable, DNS failure, expired refresh token, clock skew, etc.
    // Fall through instead of taking the site down; the page's own auth check
    // (app layout / API route) produces the correct behaviour.
    console.error("[proxy] auth check failed, continuing unauthenticated:", error);
    return NextResponse.next({ request });
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)",
  ],
};
