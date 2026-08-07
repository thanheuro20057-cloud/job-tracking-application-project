import {
  APPLICATION_COLUMNS,
  APPLICATION_STATUSES,
  buildApplicationPatch,
  mapApplicationRow,
} from "@/lib/applications";
import { logEvents } from "@/lib/events";
import { ApiError, jsonOk, readJsonBody, requireUser, withApi } from "@/lib/http";

const MAX_PAGE_SIZE = 200;
const DEFAULT_PAGE_SIZE = 100;

/**
 * GET /api/applications
 *
 * Query params (all optional):
 *   status  — one of the canonical statuses, filters server-side
 *   q       — free-text match on company or role
 *   sort    — "recent" (default) | "oldest" | "company" | "status" | "followUp"
 *   limit   — page size, capped at 200
 *   offset  — page offset
 */
export const GET = withApi(async (request: Request) => {
  const { supabase, user } = await requireUser();
  const url = new URL(request.url);

  const limit = clampInt(url.searchParams.get("limit"), DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
  const offset = clampInt(url.searchParams.get("offset"), 0, 0, Number.MAX_SAFE_INTEGER);

  let query = supabase
    .from("applications")
    .select(APPLICATION_COLUMNS, { count: "exact" })
    .eq("user_id", user.id);

  const status = url.searchParams.get("status");
  if (status && status !== "All") {
    if (!(APPLICATION_STATUSES as readonly string[]).includes(status)) {
      throw new ApiError("validation_failed", `Unknown status filter "${status}".`);
    }
    query = query.eq("status", status);
  }

  const search = url.searchParams.get("q")?.trim();
  if (search) {
    // Escape PostgREST's or() delimiters so a comma or paren can't break the filter.
    const safe = search.replace(/[(),*]/g, " ").trim();
    if (safe) {
      query = query.or(`company.ilike.%${safe}%,role.ilike.%${safe}%`);
    }
  }

  switch (url.searchParams.get("sort")) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "company":
      query = query.order("company", { ascending: true });
      break;
    case "status":
      query = query.order("status", { ascending: true }).order("created_at", { ascending: false });
      break;
    case "followUp":
      query = query
        .order("next_follow_up", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1);

  if (error) {
    throw new ApiError("upstream_error", error.message);
  }

  return jsonOk({
    items: (data ?? []).map(mapApplicationRow),
    total: count ?? 0,
    limit,
    offset,
  });
});

/** POST /api/applications — create one application. */
export const POST = withApi(async (request: Request) => {
  const { supabase, user } = await requireUser();
  const body = await readJsonBody(request);
  const patch = buildApplicationPatch(body, "create");

  const { data, error } = await supabase
    .from("applications")
    .insert({ ...patch, user_id: user.id })
    .select(APPLICATION_COLUMNS)
    .single();

  if (error || !data) {
    throw new ApiError("upstream_error", error?.message ?? "Could not save the application.");
  }

  const application = mapApplicationRow(data);

  await logEvents(supabase, user.id, application.id, [
    {
      kind: "created",
      title: "Application added",
      detail: `${application.role} at ${application.company}`,
    },
    ...(application.status !== "Applied"
      ? [
          {
            kind: "status_changed" as const,
            title: `Status set to ${application.status}`,
            detail: null,
          },
        ]
      : []),
  ]);

  return jsonOk(application, 201);
});

function clampInt(raw: string | null, fallback: number, min: number, max: number): number {
  if (raw === null) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}
