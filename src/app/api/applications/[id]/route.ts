import {
  APPLICATION_COLUMNS,
  buildApplicationPatch,
  mapApplicationRow,
} from "@/lib/applications";
import { describeChanges, logEvents } from "@/lib/events";
import { ApiError, jsonOk, readJsonBody, requireUser, withApi } from "@/lib/http";

type Params = { params: Promise<{ id: string }> };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Postgres rejects a malformed UUID with error 22P02, which Supabase surfaces as
 * a 500. Validating up front keeps a typo in the URL a clean 404.
 */
async function resolveId(params: Params["params"]): Promise<string> {
  const { id } = await params;
  if (!id || !UUID_RE.test(id)) {
    throw new ApiError("not_found", "Application not found.");
  }
  return id;
}

export const GET = withApi(async (_request: Request, { params }: Params) => {
  const id = await resolveId(params);
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("applications")
    .select(APPLICATION_COLUMNS)
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new ApiError("upstream_error", error.message);
  }
  if (!data) {
    throw new ApiError("not_found", "Application not found.");
  }

  return jsonOk(mapApplicationRow(data));
});

export const PATCH = withApi(async (request: Request, { params }: Params) => {
  const id = await resolveId(params);
  const { supabase, user } = await requireUser();
  const body = await readJsonBody(request);
  const patch = buildApplicationPatch(body, "update");

  // Read first so the timeline can describe what actually changed.
  const { data: before, error: beforeError } = await supabase
    .from("applications")
    .select(APPLICATION_COLUMNS)
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (beforeError) {
    throw new ApiError("upstream_error", beforeError.message);
  }
  if (!before) {
    throw new ApiError("not_found", "Application not found.");
  }

  const { data, error } = await supabase
    .from("applications")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select(APPLICATION_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new ApiError("upstream_error", error.message);
  }
  if (!data) {
    throw new ApiError("not_found", "Application not found.");
  }

  await logEvents(
    supabase,
    user.id,
    id,
    describeChanges(before as unknown as Record<string, unknown>, patch)
  );

  return jsonOk(mapApplicationRow(data));
});

export const DELETE = withApi(async (_request: Request, { params }: Params) => {
  const id = await resolveId(params);
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("applications")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select(APPLICATION_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new ApiError("upstream_error", error.message);
  }
  if (!data) {
    throw new ApiError("not_found", "Application not found.");
  }

  return jsonOk(mapApplicationRow(data));
});
