import { APPLICATION_COLUMNS, mapApplicationRow } from "@/lib/applications";
import { ApiError, requireUser, withApi } from "@/lib/http";

/**
 * GET /api/applications/export — download the full application list as CSV.
 *
 * Exports every row the user owns (not the current filter) so the file is a
 * complete backup rather than a snapshot of the UI state.
 */
export const GET = withApi(async () => {
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("applications")
    .select(APPLICATION_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw new ApiError("upstream_error", error.message);
  }

  const applications = (data ?? []).map(mapApplicationRow);

  const headers = [
    "Company",
    "Role",
    "Status",
    "Location",
    "Salary",
    "Source",
    "Date applied",
    "Next follow-up",
    "Interview date",
    "Interview time",
    "Contact name",
    "Contact email",
    "Job URL",
    "Notes",
    "Created at",
    "Last updated",
  ];

  const rows = applications.map((app) => [
    app.company,
    app.role,
    app.status,
    app.location,
    app.salary,
    app.source,
    app.dateApplied,
    app.nextFollowUp,
    app.interviewDate,
    app.interviewTime,
    app.contactName,
    app.contactEmail,
    app.jobUrl,
    app.notes,
    app.createdAt,
    app.updatedAt,
  ]);

  const csv = [headers, ...rows].map(toCsvLine).join("\r\n");
  const filename = `job-applications-${new Date().toISOString().slice(0, 10)}.csv`;

  // BOM so Excel opens UTF-8 accented characters correctly.
  return new Response(`﻿${csv}`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
});

function toCsvLine(cells: Array<string | null>): string {
  return cells.map(escapeCsvCell).join(",");
}

function escapeCsvCell(value: string | null): string {
  const text = value ?? "";
  // Neutralise spreadsheet formula injection: a cell starting with = + - @ is
  // executed by Excel/Sheets on open.
  const guarded = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${guarded.replace(/"/g, '""')}"`;
}
