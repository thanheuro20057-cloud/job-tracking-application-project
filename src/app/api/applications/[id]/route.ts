import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

function mapRow(row: Record<string, unknown>) {
  return {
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
  };
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("applications")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  return NextResponse.json({ data: mapRow(data) });
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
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

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.company !== undefined) updates.company = body.company;
  if (body.role !== undefined) updates.role = body.role;
  if (body.status !== undefined) updates.status = body.status;
  if (body.dateApplied !== undefined) updates.date_applied = body.dateApplied || null;
  if (body.nextFollowUp !== undefined) updates.next_follow_up = body.nextFollowUp || null;
  if (body.notes !== undefined) updates.notes = body.notes || null;
  if (body.jobUrl !== undefined) updates.job_url = body.jobUrl || null;
  if (body.interviewDate !== undefined) updates.interview_date = body.interviewDate || null;
  if (body.interviewTime !== undefined) updates.interview_time = body.interviewTime || null;
  if (body.resumeUrl !== undefined) updates.resume_url = body.resumeUrl || null;
  if (body.coverLetterUrl !== undefined) updates.cover_letter_url = body.coverLetterUrl || null;

  const { data, error } = await supabase
    .from("applications")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Application not found" }, { status: 404 });
  }

  return NextResponse.json({ data: mapRow(data) });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("applications")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  return NextResponse.json({ data: mapRow(data) });
}
