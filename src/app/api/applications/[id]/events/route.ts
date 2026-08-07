import { EVENT_COLUMNS, mapEventRow } from "@/lib/events";
import { ApiError, jsonOk, readJsonBody, requireUser, withApi } from "@/lib/http";

type Params = { params: Promise<{ id: string }> };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_NOTE_LENGTH = 1000;

async function resolveId(params: Params["params"]): Promise<string> {
  const { id } = await params;
  if (!id || !UUID_RE.test(id)) {
    throw new ApiError("not_found", "Application not found.");
  }
  return id;
}

/** GET /api/applications/:id/events — activity timeline, newest first. */
export const GET = withApi(async (_request: Request, { params }: Params) => {
  const id = await resolveId(params);
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("application_events")
    .select(EVENT_COLUMNS)
    .eq("application_id", id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    throw new ApiError("upstream_error", error.message);
  }

  return jsonOk((data ?? []).map(mapEventRow));
});

/** POST /api/applications/:id/events — append a manual note to the timeline. */
export const POST = withApi(async (request: Request, { params }: Params) => {
  const id = await resolveId(params);
  const { supabase, user } = await requireUser();
  const body = await readJsonBody(request);

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    throw new ApiError("validation_failed", "Note text is required.");
  }
  if (text.length > MAX_NOTE_LENGTH) {
    throw new ApiError(
      "validation_failed",
      `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`
    );
  }

  // Confirm ownership before writing, so a note can't be attached to someone
  // else's application id.
  const { data: owned, error: ownerError } = await supabase
    .from("applications")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (ownerError) {
    throw new ApiError("upstream_error", ownerError.message);
  }
  if (!owned) {
    throw new ApiError("not_found", "Application not found.");
  }

  const { data, error } = await supabase
    .from("application_events")
    .insert({
      application_id: id,
      user_id: user.id,
      kind: "note",
      title: "Note added",
      detail: text,
    })
    .select(EVENT_COLUMNS)
    .single();

  if (error || !data) {
    throw new ApiError("upstream_error", error?.message ?? "Could not save the note.");
  }

  return jsonOk(mapEventRow(data), 201);
});
