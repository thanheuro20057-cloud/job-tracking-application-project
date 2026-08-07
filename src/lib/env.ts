/**
 * Single source of truth for environment configuration.
 *
 * Every Supabase client in this app goes through `readSupabaseEnv()` instead of
 * reading `process.env` directly with a non-null assertion. A missing or
 * malformed value produces a structured result the caller can handle, rather
 * than a thrown error deep inside `@supabase/ssr`.
 *
 * Why this exists: `createServerClient(undefined!, undefined!)` throws
 * "Your project's URL and Key are required to create a Supabase client!".
 * When that happens inside proxy.ts (which runs on *every* request) the whole
 * app returns 500 — including static pages — and the browser surfaces it as
 * "Failed to fetch" / "NetworkError when attempting to fetch resource".
 *
 * NOTE: `process.env.NEXT_PUBLIC_*` must be referenced as a full static literal
 * so Next.js can inline the value into the client bundle. Do not refactor these
 * into dynamic lookups like `process.env[key]`.
 */

export const SUPABASE_URL_VAR = "NEXT_PUBLIC_SUPABASE_URL";
export const SUPABASE_ANON_KEY_VAR = "NEXT_PUBLIC_SUPABASE_ANON_KEY";

export type SupabaseEnvResult =
  | { ok: true; url: string; anonKey: string }
  | { ok: false; url: null; anonKey: null; problems: EnvProblem[] };

export type EnvProblem = {
  variable: string;
  reason: "missing" | "placeholder" | "malformed";
  hint: string;
};

/** Values shipped in .env.local.example — present but useless. */
const PLACEHOLDERS = new Set([
  "https://your-project-ref.supabase.co",
  "your-anon-key-here",
  "your-project-url",
  "changeme",
]);

function clean(value: string | undefined): string {
  // Strip accidental quotes/whitespace from hand-edited .env files.
  return (value ?? "").trim().replace(/^["']|["']$/g, "");
}

export function readSupabaseEnv(): SupabaseEnvResult {
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  const problems: EnvProblem[] = [];

  if (!url) {
    problems.push({
      variable: SUPABASE_URL_VAR,
      reason: "missing",
      hint: "Supabase Dashboard → Project Settings → API → Project URL",
    });
  } else if (PLACEHOLDERS.has(url)) {
    problems.push({
      variable: SUPABASE_URL_VAR,
      reason: "placeholder",
      hint: "Still set to the example value. Replace it with your real project URL.",
    });
  } else if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(url)) {
    problems.push({
      variable: SUPABASE_URL_VAR,
      reason: "malformed",
      hint: "Must be a full https URL, e.g. https://abcdefgh.supabase.co (no trailing path).",
    });
  }

  if (!anonKey) {
    problems.push({
      variable: SUPABASE_ANON_KEY_VAR,
      reason: "missing",
      hint: "Supabase Dashboard → Project Settings → API → Project API keys → anon/public",
    });
  } else if (PLACEHOLDERS.has(anonKey)) {
    problems.push({
      variable: SUPABASE_ANON_KEY_VAR,
      reason: "placeholder",
      hint: "Still set to the example value. Replace it with your real anon key.",
    });
  } else if (anonKey.length < 30) {
    problems.push({
      variable: SUPABASE_ANON_KEY_VAR,
      reason: "malformed",
      hint: "Anon keys are long tokens. This value looks truncated.",
    });
  }

  if (problems.length > 0) {
    return { ok: false, url: null, anonKey: null, problems };
  }

  return { ok: true, url, anonKey };
}

/** True when Supabase is fully configured. Safe to call on server or client. */
export function isSupabaseConfigured(): boolean {
  return readSupabaseEnv().ok;
}

export function describeEnvProblems(problems: EnvProblem[]): string {
  return problems
    .map((p) => `  - ${p.variable} (${p.reason}): ${p.hint}`)
    .join("\n");
}

/**
 * Thrown by the Supabase client factories when configuration is invalid.
 * API routes translate this into a 503 JSON response instead of an HTML crash.
 */
export class ConfigurationError extends Error {
  readonly problems: EnvProblem[];

  constructor(problems: EnvProblem[]) {
    super(
      `Supabase is not configured.\n${describeEnvProblems(problems)}\n\n` +
        `Create a .env.local file in the project root (copy .env.local.example) ` +
        `and restart the dev server.`
    );
    this.name = "ConfigurationError";
    this.problems = problems;
  }
}
