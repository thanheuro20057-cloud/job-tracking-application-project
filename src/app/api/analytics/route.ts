import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  CLOSED_STATUSES,
} from "@/lib/applications";
import { ApiError, jsonOk, requireUser, withApi } from "@/lib/http";

type Row = {
  id: string;
  company: string;
  role: string;
  status: string;
  source: string | null;
  created_at: string;
  date_applied: string | null;
  interview_date: string | null;
  interview_time: string | null;
  next_follow_up: string | null;
};

const DAY_MS = 86_400_000;

function toDayString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function shiftDays(days: number): string {
  return toDayString(new Date(Date.now() + days * DAY_MS));
}

/**
 * GET /api/analytics — aggregate metrics for the dashboard and analytics pages.
 *
 * Previously this selected only `status, created_at, interview_date,
 * next_follow_up`, so the dashboard's "upcoming" cards had no company or role
 * to display and always rendered an em-dash. The select now includes every
 * field the UI actually reads.
 */
export const GET = withApi(async () => {
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("applications")
    .select(
      "id, company, role, status, source, created_at, date_applied, interview_date, interview_time, next_follow_up"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw new ApiError("upstream_error", error.message);
  }

  const rows = (data ?? []) as Row[];
  const today = toDayString(new Date());

  // "Applied on" prefers the explicit date the user entered and falls back to
  // the row's creation timestamp, so back-dated entries land in the right week.
  const appliedDay = (row: Row) => row.date_applied ?? row.created_at.slice(0, 10);

  const countByStatus = Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [
      status,
      rows.filter((row) => row.status === status).length,
    ])
  ) as Record<ApplicationStatus, number>;

  const total = rows.length;
  const active = rows.filter(
    (row) => !CLOSED_STATUSES.includes(row.status as ApplicationStatus)
  ).length;

  const weekAgo = shiftDays(-7);
  const thisWeek = rows.filter((row) => appliedDay(row) >= weekAgo).length;

  const upcomingInterviews = rows
    .filter((row) => row.interview_date && row.interview_date >= today)
    .sort((a, b) => (a.interview_date! < b.interview_date! ? -1 : 1))
    .map((row) => ({
      id: row.id,
      company: row.company,
      role: row.role,
      interviewDate: row.interview_date,
      interviewTime: row.interview_time,
    }));

  const upcomingFollowUps = rows
    .filter(
      (row) =>
        row.next_follow_up &&
        row.next_follow_up >= today &&
        !CLOSED_STATUSES.includes(row.status as ApplicationStatus)
    )
    .sort((a, b) => (a.next_follow_up! < b.next_follow_up! ? -1 : 1))
    .map((row) => ({
      id: row.id,
      company: row.company,
      role: row.role,
      nextFollowUp: row.next_follow_up,
    }));

  const overdueFollowUps = rows
    .filter(
      (row) =>
        row.next_follow_up &&
        row.next_follow_up < today &&
        !CLOSED_STATUSES.includes(row.status as ApplicationStatus)
    )
    .sort((a, b) => (a.next_follow_up! < b.next_follow_up! ? -1 : 1))
    .map((row) => ({
      id: row.id,
      company: row.company,
      role: row.role,
      nextFollowUp: row.next_follow_up,
    }));

  // Last 8 weeks, oldest first, so the chart reads left to right.
  const weeklyActivity = Array.from({ length: 8 })
    .map((_, index) => {
      const start = shiftDays(-(index + 1) * 7);
      const end = shiftDays(-index * 7);
      const count = rows.filter((row) => {
        const day = appliedDay(row);
        return day >= start && day < end;
      }).length;
      return { label: index === 0 ? "This week" : `${index + 1}w ago`, count };
    })
    .reverse();

  const responseTimes = rows
    .filter((row) => row.interview_date)
    .map((row) => {
      const from = new Date(`${appliedDay(row)}T00:00:00Z`).getTime();
      const to = new Date(`${row.interview_date}T00:00:00Z`).getTime();
      return Math.round((to - from) / DAY_MS);
    })
    .filter((days) => days >= 0);

  const avgResponseDays =
    responseTimes.length > 0
      ? Math.round(responseTimes.reduce((sum, days) => sum + days, 0) / responseTimes.length)
      : null;

  // Which sources actually convert, not just which produce volume.
  const bySource = Object.entries(
    rows.reduce<Record<string, { total: number; interviews: number; offers: number }>>(
      (acc, row) => {
        const key = row.source?.trim() || "Unspecified";
        acc[key] ??= { total: 0, interviews: 0, offers: 0 };
        acc[key].total += 1;
        if (row.status === "Interview") acc[key].interviews += 1;
        if (row.status === "Offer") acc[key].offers += 1;
        return acc;
      },
      {}
    )
  )
    .map(([source, stats]) => ({ source, ...stats }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  const interviews = countByStatus.Interview;
  const offers = countByStatus.Offer;

  return jsonOk({
    total,
    active,
    interviews,
    offers,
    rejected: countByStatus.Rejected,
    saved: countByStatus.Saved,
    withdrawn: countByStatus.Withdrawn,
    applied: countByStatus.Applied,
    countByStatus,
    thisWeek,
    weeklyActivity,
    avgResponseDays,
    upcomingInterviews,
    upcomingFollowUps,
    overdueFollowUps,
    bySource,
    longestStreakWeeks: longestActiveWeekStreak(weeklyActivity),
  });
});

/** Consecutive most-recent weeks with at least one application. */
function longestActiveWeekStreak(weekly: Array<{ count: number }>): number {
  let streak = 0;
  for (let i = weekly.length - 1; i >= 0; i -= 1) {
    if (weekly[i].count === 0) break;
    streak += 1;
  }
  return streak;
}
