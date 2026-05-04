import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: apps, error } = await supabase
    .from("applications")
    .select("status, created_at, interview_date, next_follow_up")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = apps ?? [];
  const total = rows.length;
  const interviews = rows.filter((r) => r.status === "Interview").length;
  const offers = rows.filter((r) => r.status === "Offer").length;
  const rejected = rows.filter((r) => r.status === "Rejected").length;

  // Applications submitted in the last 7 days
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const thisWeek = rows.filter((r) => new Date(r.created_at) >= weekAgo).length;

  // Upcoming interviews (interview_date in the future)
  const today = new Date().toISOString().slice(0, 10);
  const upcomingInterviews = rows.filter(
    (r) => r.interview_date && r.interview_date >= today
  );

  // Upcoming follow-ups
  const upcomingFollowUps = rows.filter(
    (r) => r.next_follow_up && r.next_follow_up >= today
  );

  // Weekly breakdown: last 4 weeks
  const weeklyActivity = Array.from({ length: 4 }).map((_, i) => {
    const start = new Date();
    start.setDate(start.getDate() - (i + 1) * 7);
    const end = new Date();
    end.setDate(end.getDate() - i * 7);
    const count = rows.filter((r) => {
      const d = new Date(r.created_at);
      return d >= start && d < end;
    }).length;
    return { label: `Week ${4 - i}`, count };
  });

  // Avg response time: days from applied to interview (rough estimate)
  const responseTimes = rows
    .filter((r) => r.interview_date && r.created_at)
    .map((r) => {
      const applied = new Date(r.created_at);
      const interview = new Date(r.interview_date!);
      return Math.max(0, Math.round((interview.getTime() - applied.getTime()) / 86400000));
    });
  const avgResponseDays =
    responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : null;

  return NextResponse.json({
    data: {
      total,
      interviews,
      offers,
      rejected,
      thisWeek,
      weeklyActivity,
      avgResponseDays,
      upcomingInterviews,
      upcomingFollowUps,
    },
  });
}
