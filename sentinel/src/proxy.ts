import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { safeNextPath } from "@/lib/safe-redirect";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Runs before every page (Next.js 16 renamed "middleware" to "proxy").
 *
 *  1. Adds a Content-Security-Policy with a fresh nonce. Next.js puts the nonce
 *     on its own scripts; an injected script has none, so it will not run.
 *  2. /dashboard/* needs a session, otherwise redirect to /login?next=…
 *  3. /login with a session redirects on to the dashboard.
 *
 * This is a convenience redirect, not the security boundary. The data itself
 * is protected by row-level security in Postgres.
 */
export async function proxy(request: NextRequest) {
  const csp = buildCsp(Buffer.from(crypto.randomUUID()).toString("base64"));

  const { pathname, search, searchParams } = request.nextUrl;
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isLogin = pathname === "/login";

  // Public pages, above all /view/*, never wait on an auth lookup.
  if (!isDashboard && !isLogin) return nextResponse(request, csp);

  let response = nextResponse(request, csp);

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        // A session can be split over several cookies, so build the response
        // once and then set them all. Rebuilding it per cookie would keep only
        // the last one and corrupt the session.
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = nextResponse(request, csp);
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // getUser() verifies the token with Supabase; getSession() would trust the cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isDashboard && !user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return redirectWithCookies(login, response);
  }

  if (isLogin && user) {
    const target = new URL(safeNextPath(searchParams.get("next")), request.url);
    return redirectWithCookies(target, response);
  }

  return response;
}

/** Continue to the page, passing the CSP on so Next.js can read the nonce. */
function nextResponse(request: NextRequest, csp: string) {
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

/** Redirect without losing a session that was refreshed during this request. */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

function buildCsp(nonce: string): string {
  // React needs eval() for its development error overlay, never in production.
  const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const supabase = new URL(SUPABASE_URL).origin;

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${devEval}`,
    // Charts and the PDF viewer position things with style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self' data:",
    `connect-src 'self' ${supabase} ${supabase.replace(/^http/, "ws")}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export const config = {
  // Pages only: skip the API, Next.js assets, and files such as /icon.svg.
  matcher: ["/((?!api/|_next/|pdfjs/|.*\\.(?:svg|ico|txt|png)$).*)"],
};
