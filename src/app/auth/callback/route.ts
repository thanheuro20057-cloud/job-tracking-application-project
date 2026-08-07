import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * OAuth / magic-link callback.
 *
 * The `next` parameter is validated before use: without the check, an attacker
 * could send `?next=https://evil.example` and turn this route into an open
 * redirect that looks like it came from the app.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next");

  const next =
    requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/dashboard";

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[auth/callback] code exchange failed:", error.message);
      return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
    }
    return NextResponse.redirect(`${origin}${next}`);
  } catch (error) {
    console.error("[auth/callback] unexpected failure:", error);
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }
}
