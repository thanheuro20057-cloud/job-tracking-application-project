import { NextResponse } from "next/server";
import { ConfigurationError } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { ApiError, type ApiErrorCode, STATUS_BY_CODE } from "@/lib/errors";

export { ApiError, type ApiErrorCode } from "@/lib/errors";

/**
 * Shared HTTP plumbing for every route under src/app/api.
 *
 * The contract: an API route ALWAYS responds with JSON of the shape
 * `{ data }` or `{ error, code }`. Never HTML. An unhandled throw in a route
 * handler makes Next render its HTML error page, and the client's
 * `response.json()` then fails with a parse error that surfaces to users as a
 * generic "Failed to fetch" — which is exactly the class of bug this prevents.
 */

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(
    { data },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export function jsonError(
  code: ApiErrorCode,
  message: string,
  details?: unknown
) {
  return NextResponse.json(
    { error: message, code, ...(details === undefined ? {} : { details }) },
    { status: STATUS_BY_CODE[code], headers: { "Cache-Control": "no-store" } }
  );
}

function toResponse(error: unknown) {
  if (error instanceof ApiError) {
    return jsonError(error.code, error.message, error.details);
  }

  if (error instanceof ConfigurationError) {
    console.error("[api] configuration error:", error.message);
    return jsonError(
      "not_configured",
      "Server is not configured to reach the database. Open /setup for instructions.",
      { problems: error.problems }
    );
  }

  // Network-level failures reaching Supabase (DNS, TLS, timeouts) arrive as
  // TypeError: fetch failed. Report them as 502 so the client can offer a retry
  // rather than showing a misleading "your data is gone" empty state.
  if (error instanceof TypeError && /fetch failed|network/i.test(error.message)) {
    console.error("[api] upstream unreachable:", error);
    return jsonError(
      "upstream_error",
      "Could not reach the database. Check your connection and try again."
    );
  }

  console.error("[api] unhandled error:", error);
  return jsonError("internal_error", "Something went wrong on our side.");
}

/** Wraps a route handler so no exception can ever escape as HTML. */
export function withApi<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>
) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return toResponse(error);
    }
  };
}

/**
 * Resolves the signed-in user or throws `ApiError("unauthorized")`.
 * Centralised so every route enforces auth identically.
 */
export async function requireUser(): Promise<{
  supabase: SupabaseClient;
  user: User;
}> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new ApiError("unauthorized", "You must be signed in to do that.");
  }

  return { supabase, user };
}

/** Parses a JSON body, throwing a clean 400 on malformed input. */
export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError("bad_request", "Request body must be valid JSON.");
  }

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError("bad_request", "Request body must be a JSON object.");
  }

  return body as Record<string, unknown>;
}
