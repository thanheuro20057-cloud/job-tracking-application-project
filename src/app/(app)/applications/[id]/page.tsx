"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  addApplicationNote,
  type Application,
  type ApplicationEvent,
  deleteApplication,
  getApplicationById,
  getApplicationEvents,
  getDocumentUrl,
  updateApplication,
} from "@/lib/api";
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  isFollowUpOverdue,
} from "@/lib/applications";
import {
  documentName,
  formatDate,
  formatDateTime,
  formatTime,
  relativeDay,
  todayISO,
} from "@/lib/format";
import StatusBadge, { statusClass } from "@/components/StatusBadge";
import { ErrorState, SkeletonRows } from "@/components/States";
import { useToast } from "@/components/Toast";

export default function ApplicationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const id = typeof params.id === "string" ? params.id : "";

  const [application, setApplication] = useState<Application | null>(null);
  const [events, setEvents] = useState<ApplicationEvent[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [note, setNote] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);

  const load = useCallback(async () => {
    if (!id) {
      setError("That application link is not valid.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const detail = await getApplicationById(id);
      setApplication(detail);
      // The timeline is supplementary — a failure here must not blank the page.
      try {
        setEvents(await getApplicationEvents(id));
      } catch {
        setEvents([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load this application."
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (status: ApplicationStatus) => {
    if (!application || status === application.status) return;
    setIsBusy(true);
    try {
      const updated = await updateApplication(application.id, { status });
      setApplication(updated);
      setEvents(await getApplicationEvents(application.id));
      toast(`Status changed to ${status}.`, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update status.", "error");
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddNote = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = note.trim();
    if (!text || !application) return;

    setIsSavingNote(true);
    try {
      const created = await addApplicationNote(application.id, text);
      setEvents((current) => [created, ...current]);
      setNote("");
      toast("Note added.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not save the note.", "error");
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleDelete = async () => {
    if (!application) return;
    const confirmed = window.confirm(
      `Delete ${application.role} at ${application.company}? This cannot be undone.`
    );
    if (!confirmed) return;

    setIsBusy(true);
    try {
      await deleteApplication(application.id);
      toast("Application deleted.", "success");
      router.push("/applications");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete.", "error");
      setIsBusy(false);
    }
  };

  const openDocument = async (ref: string) => {
    if (/^https?:\/\//i.test(ref)) {
      window.open(ref, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      const { url } = await getDocumentUrl(ref);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not open the file.", "error");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 animate-pulse rounded-2xl bg-secondary" />
        <SkeletonRows count={4} />
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="space-y-4">
        <ErrorState
          title="Application unavailable"
          message={error || "Application not found."}
          onRetry={id ? load : undefined}
        />
        <Link
          href="/applications"
          className="inline-block rounded-2xl border border-border px-4 py-2 text-xs font-semibold"
        >
          Back to applications
        </Link>
      </div>
    );
  }

  const today = todayISO();
  const overdue = isFollowUpOverdue(application, today);

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Application details
          </p>
          <h1 className="font-display text-3xl font-semibold">{application.company}</h1>
          <p className="text-sm text-muted-foreground">
            {application.role}
            {application.location ? ` · ${application.location}` : ""}
            {application.salary ? ` · ${application.salary}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={application.status}
            disabled={isBusy}
            aria-label="Change status"
            onChange={(event) =>
              handleStatusChange(event.target.value as ApplicationStatus)
            }
            className={`cursor-pointer rounded-full border-0 px-4 py-2 text-xs font-semibold ${statusClass(
              application.status
            )} disabled:opacity-50`}
          >
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status} className="bg-card text-foreground">
                {status}
              </option>
            ))}
          </select>
          <Link
            href={`/applications/${application.id}/edit`}
            className="rounded-2xl border border-border px-4 py-2 text-xs font-semibold"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isBusy}
            className="rounded-2xl border border-border px-4 py-2 text-xs font-semibold text-status-rejected-foreground disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </section>

      {overdue ? (
        <p className="rounded-2xl border border-border bg-status-rejected px-4 py-3 text-sm font-medium text-status-rejected-foreground">
          Follow-up was due {relativeDay(application.nextFollowUp).toLowerCase()} (
          {formatDate(application.nextFollowUp)}).
        </p>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card title="Job posting">
            {application.jobUrl ? (
              <a
                href={application.jobUrl}
                target="_blank"
                rel="noreferrer"
                className="break-all text-sm font-medium underline"
              >
                {application.jobUrl}
              </a>
            ) : (
              <p className="text-sm text-muted-foreground">
                No link saved.{" "}
                <Link
                  href={`/applications/${application.id}/edit`}
                  className="font-medium text-foreground underline"
                >
                  Add one
                </Link>
                .
              </p>
            )}
            {application.source ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Found via {application.source}
              </p>
            ) : null}
          </Card>

          <Card title="Interview">
            {application.interviewDate ? (
              <div className="space-y-1 text-sm">
                <p className="font-semibold">
                  {formatDate(application.interviewDate)}
                  {application.interviewTime
                    ? ` at ${formatTime(application.interviewTime)}`
                    : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {relativeDay(application.interviewDate)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Not scheduled.</p>
            )}
          </Card>

          <Card title="Notes">
            {application.notes ? (
              <p className="whitespace-pre-wrap text-sm">{application.notes}</p>
            ) : (
              <p className="text-sm text-muted-foreground">
                No notes yet. Add running commentary below, or longer notes in edit mode.
              </p>
            )}
          </Card>

          <Card title="Activity timeline">
            <form className="flex gap-2" onSubmit={handleAddNote}>
              <input
                className="flex-1 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm"
                placeholder="Add a note — call summary, next step…"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={1000}
                aria-label="New timeline note"
              />
              <button
                type="submit"
                disabled={isSavingNote || !note.trim()}
                className="rounded-2xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
              >
                {isSavingNote ? "Adding…" : "Add"}
              </button>
            </form>

            <div className="mt-4 space-y-3">
              {events.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border bg-secondary px-4 py-3 text-xs text-muted-foreground">
                  No activity recorded yet. Status changes and edits appear here
                  automatically.
                </p>
              ) : (
                events.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-2xl border border-border/70 bg-card px-4 py-3"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold">{event.title}</p>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(event.createdAt)}
                      </span>
                    </div>
                    {event.detail ? (
                      <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
                        {event.detail}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Details">
            <dl className="space-y-2 text-sm">
              <Row label="Status">
                <StatusBadge status={application.status} />
              </Row>
              <Row label="Date applied">
                {formatDate(application.dateApplied ?? application.createdAt)}
              </Row>
              <Row label="Next follow-up">
                <span
                  className={
                    overdue ? "font-semibold text-status-rejected-foreground" : ""
                  }
                >
                  {application.nextFollowUp
                    ? `${formatDate(application.nextFollowUp)} · ${relativeDay(
                        application.nextFollowUp
                      )}`
                    : "Not scheduled"}
                </span>
              </Row>
              <Row label="Location">{application.location ?? "—"}</Row>
              <Row label="Salary">{application.salary ?? "—"}</Row>
              <Row label="Source">{application.source ?? "—"}</Row>
              <Row label="Added">{formatDateTime(application.createdAt)}</Row>
              <Row label="Last updated">
                {formatDateTime(application.updatedAt ?? application.createdAt)}
              </Row>
            </dl>
          </Card>

          <Card title="Contact">
            {application.contactName || application.contactEmail ? (
              <div className="space-y-1 text-sm">
                {application.contactName ? (
                  <p className="font-semibold">{application.contactName}</p>
                ) : null}
                {application.contactEmail ? (
                  <a
                    className="break-all text-sm underline"
                    href={`mailto:${application.contactEmail}`}
                  >
                    {application.contactEmail}
                  </a>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No contact saved.</p>
            )}
          </Card>

          <Card title="Documents">
            <div className="space-y-2">
              <DocumentRow
                label="Resume"
                value={application.resumeUrl}
                onOpen={openDocument}
              />
              <DocumentRow
                label="Cover letter"
                value={application.coverLetterUrl}
                onOpen={openDocument}
              />
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-border bg-card p-6">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function DocumentRow({
  label,
  value,
  onOpen,
}: {
  label: string;
  value: string | null;
  onOpen: (ref: string) => void;
}) {
  if (!value) {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-border/70 bg-secondary px-4 py-3 text-sm text-muted-foreground">
        <span>{label}</span>
        <span className="text-xs">Not uploaded</span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-secondary px-4 py-3 text-sm">
      <div className="min-w-0">
        <p className="font-medium">{label}</p>
        <p className="truncate text-xs text-muted-foreground" title={documentName(value)}>
          {documentName(value)}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onOpen(value)}
        className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold"
      >
        Open
      </button>
    </div>
  );
}
