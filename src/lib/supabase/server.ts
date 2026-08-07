import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { ConfigurationError, readSupabaseEnv } from "@/lib/env";

/**
 * Server-side Supabase client bound to the request cookie jar.
 *
 * Throws `ConfigurationError` (not a raw Supabase error) when env vars are
 * missing, so callers can distinguish "app is misconfigured" from "query
 * failed" and respond with a useful 503 instead of an HTML 500 page.
 */
export async function createClient() {
  const env = readSupabaseEnv();
  if (!env.ok) {
    throw new ConfigurationError(env.problems);
  }

  const cookieStore = await cookies();

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // setAll called from a Server Component — proxy.ts handles refresh.
        }
      },
    },
  });
}
