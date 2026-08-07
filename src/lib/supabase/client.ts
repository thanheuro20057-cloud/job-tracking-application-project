import { createBrowserClient } from "@supabase/ssr";
import { ConfigurationError, readSupabaseEnv } from "@/lib/env";

/**
 * Browser Supabase client. Throws `ConfigurationError` when the public env vars
 * were not inlined at build time, which is far more actionable than the generic
 * "Your project's URL and Key are required" message from @supabase/ssr.
 */
export function createClient() {
  const env = readSupabaseEnv();
  if (!env.ok) {
    throw new ConfigurationError(env.problems);
  }

  return createBrowserClient(env.url, env.anonKey);
}

/** Non-throwing variant for components that must render even when unconfigured. */
export function tryCreateClient() {
  const env = readSupabaseEnv();
  if (!env.ok) return null;
  return createBrowserClient(env.url, env.anonKey);
}
