import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("applications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const mapped = (data ?? []).map((row) => ({
    id: row.id,
    company: row.company,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    dateApplied: row.date_applied,
    nextFollowUp: row.next_follow_up,
    notes: row.notes,
    jobUrl: row.job_url,
    interviewDate: row.interview_date,
    interviewTime: row.interview_time,
    resumeUrl: row.resume_url,
    coverLetterUrl: row.cover_letter_url,
  }));

  return NextResponse.json({ data: mapped });
}

export async function POST(request: Request) {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { company, role, status, dateApplied, nextFollowUp, notes, jobUrl, interviewDate, interviewTime, resumeUrl, coverLetterUrl } = body as Record<string, string>;

  if (!company || !role) {
    return NextResponse.json({ error: "company and role are required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("applications")
    .insert({
      user_id: user.id,
      company,
      role,
      status: status || "Applied",
      date_applied: dateApplied || null,
      next_follow_up: nextFollowUp || null,
      notes: notes || null,
      job_url: jobUrl || null,
      interview_date: interviewDate || null,
      interview_time: interviewTime || null,
      resume_url: resumeUrl || null,
      cover_letter_url: coverLetterUrl || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    data: {
      id: data.id,
      company: data.company,
      role: data.role,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      dateApplied: data.date_applied,
      nextFollowUp: data.next_follow_up,
      notes: data.notes,
      jobUrl: data.job_url,
      interviewDate: data.interview_date,
      interviewTime: data.interview_time,
      resumeUrl: data.resume_url,
      coverLetterUrl: data.cover_letter_url,
    },
  }, { status: 201 });
}
