import { NextResponse } from "next/server";
import { safeNextPath } from "@/lib/safe-redirect";
import { createSupabaseServer } from "@/lib/supabase-server";

/**
 * GET /auth/callback
 *
 * Where the link in a confirmation email lands. Swaps the one-time `code` for
 * a session cookie, then continues to `next`.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(safeNextPath(searchParams.get("next")), origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=link", origin));
}
