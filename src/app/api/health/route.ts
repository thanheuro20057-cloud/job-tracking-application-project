import { NextResponse } from "next/server";
import { readSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/health — machine-readable diagnosis of why the app might be failing.
 *
 * Deliberately does not use `withApi`/`requireUser`: it must answer even when
 * nothing is configured and nobody is signed in. Returns 200 when healthy,
 * 503 otherwise, so uptime checks and `curl -f` behave sensibly.
 */
export async function GET() {
  const env = readSupabaseEnv();

  const checks: Record<string, { ok: boolean; detail: string }> = {
    env: env.ok
      ? { ok: true, detail: "Supabase environment variables present and well-formed." }
      : {
          ok: false,
          detail: env.problems
            .map((problem) => `${problem.variable}: ${problem.reason}`)
            .join("; "),
        },
  };

  if (env.ok) {
    try {
      const supabase = await createClient();
      // Cheapest query that proves connectivity, auth config, and that the
      // table + RLS exist. Unauthenticated callers legitimately get 0 rows.
      const started = Date.now();
      const { error } = await supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .limit(1);
      const elapsed = Date.now() - started;

      checks.database = error
        ? { ok: false, detail: `Query failed: ${error.message}` }
        : { ok: true, detail: `Reachable in ${elapsed}ms.` };
    } catch (error) {
      checks.database = {
        ok: false,
        detail: error instanceof Error ? error.message : "Unknown database error.",
      };
    }
  } else {
    checks.database = { ok: false, detail: "Skipped — environment not configured." };
  }

  const healthy = Object.values(checks).every((check) => check.ok);

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      checks,
      ...(healthy ? {} : { fix: "Open /setup for step-by-step instructions." }),
    },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
