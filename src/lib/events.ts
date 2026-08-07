import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Activity timeline helpers.
 *
 * Logging is best-effort: a failure to append an event must never fail the
 * write the user actually asked for. Errors are logged, not propagated.
 */

export const EVENT_KINDS = [
  "created",
  "status_changed",
  "note",
  "follow_up",
  "interview",
  "document",
  "updated",
] as const;

export type EventKind = (typeof EVENT_KINDS)[number];

export type ApplicationEventDTO = {
  id: string;
  kind: EventKind;
  title: string;
  detail: string | null;
  createdAt: string;
};

export const EVENT_COLUMNS = "id, kind, title, detail, created_at";

export function mapEventRow(input: unknown): ApplicationEventDTO {
  const row = (input ?? {}) as Record<string, unknown>;
  const kind = String(row.kind ?? "updated");
  return {
    id: String(row.id ?? ""),
    kind: (EVENT_KINDS as readonly string[]).includes(kind)
      ? (kind as EventKind)
      : "updated",
    title: String(row.title ?? ""),
    detail: typeof row.detail === "string" && row.detail ? row.detail : null,
    createdAt: String(row.created_at ?? ""),
  };
}

export async function logEvents(
  supabase: SupabaseClient,
  userId: string,
  applicationId: string,
  events: Array<{ kind: EventKind; title: string; detail?: string | null }>
): Promise<void> {
  if (events.length === 0) return;

  const { error } = await supabase.from("application_events").insert(
    events.map((event) => ({
      application_id: applicationId,
      user_id: userId,
      kind: event.kind,
      title: event.title,
      detail: event.detail ?? null,
    }))
  );

  if (error) {
    console.error("[events] failed to log activity:", error.message);
  }
}

const FIELD_LABELS: Record<string, string> = {
  company: "Company",
  role: "Role",
  location: "Location",
  salary: "Salary",
  contact_name: "Contact",
  contact_email: "Contact email",
  source: "Source",
  date_applied: "Date applied",
  next_follow_up: "Next follow-up",
  notes: "Notes",
  job_url: "Job posting URL",
  interview_date: "Interview date",
  interview_time: "Interview time",
  resume_url: "Resume",
  cover_letter_url: "Cover letter",
};

/**
 * Turns a column patch into human-readable timeline entries by diffing against
 * the row as it was before the update.
 */
export function describeChanges(
  before: Record<string, unknown>,
  patch: Record<string, unknown>
): Array<{ kind: EventKind; title: string; detail?: string | null }> {
  const events: Array<{ kind: EventKind; title: string; detail?: string | null }> = [];
  const changedLabels: string[] = [];

  for (const [column, next] of Object.entries(patch)) {
    const previous = before[column] ?? null;
    const normalizedNext = next ?? null;
    if (String(previous ?? "") === String(normalizedNext ?? "")) continue;

    if (column === "status") {
      events.push({
        kind: "status_changed",
        title: `Status changed to ${String(normalizedNext)}`,
        detail: previous ? `Previously ${String(previous)}` : null,
      });
      continue;
    }

    if (column === "interview_date" && normalizedNext) {
      events.push({
        kind: "interview",
        title: `Interview set for ${String(normalizedNext)}`,
        detail: null,
      });
      continue;
    }

    if (column === "next_follow_up" && normalizedNext) {
      events.push({
        kind: "follow_up",
        title: `Follow-up scheduled for ${String(normalizedNext)}`,
        detail: null,
      });
      continue;
    }

    if (column === "resume_url" || column === "cover_letter_url") {
      if (normalizedNext) {
        events.push({
          kind: "document",
          title: `${FIELD_LABELS[column]} attached`,
          detail: null,
        });
      }
      continue;
    }

    changedLabels.push(FIELD_LABELS[column] ?? column);
  }

  if (changedLabels.length > 0) {
    events.push({
      kind: "updated",
      title: "Details updated",
      detail: changedLabels.join(", "),
    });
  }

  return events;
}
