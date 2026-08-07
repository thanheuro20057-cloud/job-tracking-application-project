"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ApiRequestError,
  type Application,
  deleteApplication,
  getApplications,
  updateApplication,
} from "@/lib/api";
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  isFollowUpOverdue,
} from "@/lib/applications";
import { formatDate, relativeDay, todayISO } from "@/lib/format";
import StatusBadge, { statusClass } from "@/components/StatusBadge";
import { EmptyState, ErrorState, SkeletonRows } from "@/components/States";
import ExportButton from "@/components/ExportButton";
import { useToast } from "@/components/Toast";

type SortKey = "recent" | "oldest" | "company" | "status" | "followUp";
type ViewMode = "table" | "board";

const FILTERS = ["All", ...APPLICATION_STATUSES] as const;
const PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 300;

export default function ApplicationsPage() {
  const { toast } = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("recent");
  const [view, setView] = useState<ViewMode>("table");
  const [page, setPage] = useState(0);

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [pendingId, setPendingId] = useState<string | null>(null);

  // Guards against a slow early request overwriting a newer one's results.
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setIsLoading(true);
    setError("");
    try {
      const result = await getApplications({
        status: statusFilter,
        q: search,
        sort: sortBy,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      });
      if (id !== requestId.current) return;
      setApplications(result.items);
      setTotal(result.total);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(
        err instanceof ApiRequestError || err instanceof Error
          ? err.message
          : "Could not load your applications."
      );
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, [page, search, sortBy, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  // Debounce so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const today = useMemo(() => todayISO(), []);
  const overdueCount = applications.filter((app) =>
    isFollowUpOverdue(app, today)
  ).length;

  const handleStatusChange = async (app: Application, status: ApplicationStatus) => {
    if (status === app.status) return;

    const previous = applications;
    // Optimistic: the list reorders instantly, then reconciles with the server.
    setApplications((current) =>
      current.map((item) => (item.id === app.id ? { ...item, status } : item))
    );
    setPendingId(app.id);

    try {
      await updateApplication(app.id, { status });
      toast(`${app.company} moved to ${status}.`, "success");
      // Counts and ordering depend on status, so refetch.
      load();
    } catch (err) {
      setApplications(previous);
      toast(
        err instanceof Error ? err.message : "Could not update the status.",
        "error"
      );
    } finally {
      setPendingId(null);
    }
  };

  const handleDelete = async (app: Application) => {
    const confirmed = window.confirm(
      `Delete ${app.role} at ${app.company}? This cannot be undone.`
    );
    if (!confirmed) return;

    setPendingId(app.id);
    try {
      await deleteApplication(app.id);
      setApplications((current) => current.filter((item) => item.id !== app.id));
      setTotal((current) => Math.max(0, current - 1));
      toast(`Deleted ${app.role} at ${app.company}.`, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete.", "error");
    } finally {
      setPendingId(null);
    }
  };

  const hasFilters = statusFilter !== "All" || search.length > 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Applications</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading && applications.length === 0
              ? "Loading…"
              : `${total} application${total === 1 ? "" : "s"} tracked`}
            {overdueCount > 0 ? (
              <span className="ml-2 rounded-full bg-status-rejected px-2 py-0.5 text-xs font-semibold text-status-rejected-foreground">
                {overdueCount} follow-up{overdueCount === 1 ? "" : "s"} overdue
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportButton />
          <Link
            className="rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_24px_rgba(16,20,24,0.2)]"
            href="/applications/new"
          >
            New application
          </Link>
        </div>
      </section>

      <section className="rounded-card border border-border bg-card p-6">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={statusFilter === filter}
                onClick={() => {
                  setStatusFilter(filter);
                  setPage(0);
                }}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  statusFilter === filter
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-foreground hover:bg-muted"
                }`}
              >
                {filter}
              </button>
            ))}
            <div className="ms-auto flex rounded-full border border-border p-1">
              {(["table", "board"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={view === mode}
                  onClick={() => setView(mode)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                    view === mode ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
            <input
              className="w-full rounded-2xl border border-border bg-card px-4 py-3 text-sm"
              placeholder="Search by company or role"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              type="search"
              aria-label="Search applications"
            />
            <select
              className="w-full rounded-2xl border border-border bg-card px-4 py-3 text-sm"
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value as SortKey);
                setPage(0);
              }}
              aria-label="Sort applications"
            >
              <option value="recent">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="company">Company A–Z</option>
              <option value="status">Status</option>
              <option value="followUp">Next follow-up</option>
            </select>
          </div>
        </div>

        <div className="mt-6">
          {error ? (
            <ErrorState message={error} onRetry={load} isRetrying={isLoading} />
          ) : isLoading && applications.length === 0 ? (
            <SkeletonRows count={5} />
          ) : applications.length === 0 ? (
            <EmptyState
              title={hasFilters ? "No matches" : "No applications yet"}
              message={
                hasFilters
                  ? "Try a different search term or clear the status filter."
                  : "Add your first application to start tracking interviews and follow-ups."
              }
              actionLabel={hasFilters ? undefined : "Add application"}
              actionHref={hasFilters ? undefined : "/applications/new"}
            />
          ) : view === "board" ? (
            <BoardView
              applications={applications}
              pendingId={pendingId}
              onStatusChange={handleStatusChange}
            />
          ) : (
            <TableView
              applications={applications}
              today={today}
              pendingId={pendingId}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
            />
          )}
        </div>

        {totalPages > 1 ? (
          <div className="mt-6 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={page === 0 || isLoading}
              className="rounded-full border border-border px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-muted-foreground">
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
              disabled={page >= totalPages - 1 || isLoading}
              className="rounded-full border border-border px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

const GRID =
  "grid grid-cols-[1.4fr_1.3fr_0.9fr_0.9fr_0.9fr_0.8fr_auto] gap-3 items-center";

function TableView({
  applications,
  today,
  pendingId,
  onStatusChange,
  onDelete,
}: {
  applications: Application[];
  today: string;
  pendingId: string | null;
  onStatusChange: (app: Application, status: ApplicationStatus) => void;
  onDelete: (app: Application) => void;
}) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-border/70 md:block">
        <div
          className={`${GRID} bg-secondary px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground`}
        >
          <div>Company</div>
          <div>Role</div>
          <div>Status</div>
          <div>Applied</div>
          <div>Interview</div>
          <div>Follow-up</div>
          <div className="text-right">Actions</div>
        </div>
        {applications.map((app) => {
          const overdue = isFollowUpOverdue(app, today);
          return (
            <div
              key={app.id}
              className={`${GRID} border-t border-border/70 px-4 py-3 text-sm transition ${
                pendingId === app.id ? "opacity-50" : ""
              }`}
            >
              <div className="min-w-0">
                <Link
                  href={`/applications/${app.id}`}
                  className="block truncate font-semibold hover:underline"
                >
                  {app.company}
                </Link>
                <p className="truncate text-xs text-muted-foreground">
                  {app.location || app.source || "—"}
                </p>
              </div>
              <p className="min-w-0 truncate">{app.role}</p>
              <StatusSelect
                app={app}
                disabled={pendingId === app.id}
                onChange={onStatusChange}
              />
              <div className="text-xs text-muted-foreground">
                {formatDate(app.dateApplied ?? app.createdAt)}
              </div>
              <div className="text-xs text-muted-foreground">
                {app.interviewDate ? formatDate(app.interviewDate) : "—"}
              </div>
              <div
                className={`text-xs ${
                  overdue
                    ? "font-semibold text-status-rejected-foreground"
                    : "text-muted-foreground"
                }`}
              >
                {app.nextFollowUp ? relativeDay(app.nextFollowUp) : "—"}
              </div>
              <RowActions app={app} disabled={pendingId === app.id} onDelete={onDelete} />
            </div>
          );
        })}
      </div>

      <div className="space-y-4 md:hidden">
        {applications.map((app) => {
          const overdue = isFollowUpOverdue(app, today);
          return (
            <div
              key={app.id}
              className={`rounded-2xl border border-border/70 bg-card p-4 text-sm ${
                pendingId === app.id ? "opacity-50" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/applications/${app.id}`}
                    className="block truncate font-semibold hover:underline"
                  >
                    {app.company}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">{app.role}</p>
                </div>
                <StatusBadge status={app.status} />
              </div>
              <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                <p>Applied: {formatDate(app.dateApplied ?? app.createdAt)}</p>
                <p>Interview: {app.interviewDate ? formatDate(app.interviewDate) : "—"}</p>
                <p className={overdue ? "font-semibold text-status-rejected-foreground" : ""}>
                  Follow-up: {app.nextFollowUp ? relativeDay(app.nextFollowUp) : "—"}
                </p>
              </div>
              <div className="mt-4 flex gap-2">
                <Link
                  className="flex-1 rounded-full border border-border px-3 py-2 text-center text-xs font-semibold"
                  href={`/applications/${app.id}`}
                >
                  View
                </Link>
                <Link
                  className="flex-1 rounded-full border border-border px-3 py-2 text-center text-xs font-semibold"
                  href={`/applications/${app.id}/edit`}
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => onDelete(app)}
                  disabled={pendingId === app.id}
                  className="rounded-full border border-border px-3 py-2 text-xs font-semibold text-status-rejected-foreground disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function StatusSelect({
  app,
  disabled,
  onChange,
}: {
  app: Application;
  disabled: boolean;
  onChange: (app: Application, status: ApplicationStatus) => void;
}) {
  return (
    <select
      value={app.status}
      disabled={disabled}
      aria-label={`Status for ${app.role} at ${app.company}`}
      onChange={(event) => onChange(app, event.target.value as ApplicationStatus)}
      className={`w-fit cursor-pointer rounded-full border-0 px-3 py-1 text-xs font-medium ${statusClass(
        app.status
      )} disabled:opacity-50`}
    >
      {APPLICATION_STATUSES.map((status) => (
        <option key={status} value={status} className="bg-card text-foreground">
          {status}
        </option>
      ))}
    </select>
  );
}

function RowActions({
  app,
  disabled,
  onDelete,
}: {
  app: Application;
  disabled: boolean;
  onDelete: (app: Application) => void;
}) {
  return (
    <div className="flex justify-end gap-2 text-xs">
      <Link
        className="rounded-full border border-border px-3 py-1 font-semibold"
        href={`/applications/${app.id}`}
      >
        View
      </Link>
      <Link
        className="rounded-full border border-border px-3 py-1 font-semibold"
        href={`/applications/${app.id}/edit`}
      >
        Edit
      </Link>
      <button
        type="button"
        onClick={() => onDelete(app)}
        disabled={disabled}
        aria-label={`Delete ${app.role} at ${app.company}`}
        className="rounded-full border border-border px-3 py-1 font-semibold text-status-rejected-foreground disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  );
}

/** Pipeline view: one column per status, so the search reads at a glance. */
function BoardView({
  applications,
  pendingId,
  onStatusChange,
}: {
  applications: Application[];
  pendingId: string | null;
  onStatusChange: (app: Application, status: ApplicationStatus) => void;
}) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {APPLICATION_STATUSES.map((status) => {
        const column = applications.filter((app) => app.status === status);
        return (
          <div key={status} className="w-64 shrink-0 rounded-2xl bg-secondary/70 p-3">
            <div className="flex items-center justify-between px-1 pb-2">
              <StatusBadge status={status} />
              <span className="text-xs font-semibold text-muted-foreground">
                {column.length}
              </span>
            </div>
            <div className="space-y-2">
              {column.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                  Empty
                </p>
              ) : (
                column.map((app) => (
                  <div
                    key={app.id}
                    className={`rounded-xl border border-border bg-card p-3 ${
                      pendingId === app.id ? "opacity-50" : ""
                    }`}
                  >
                    <Link
                      href={`/applications/${app.id}`}
                      className="block truncate text-sm font-semibold hover:underline"
                    >
                      {app.company}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{app.role}</p>
                    <select
                      value={app.status}
                      disabled={pendingId === app.id}
                      aria-label={`Move ${app.role} at ${app.company}`}
                      onChange={(event) =>
                        onStatusChange(app, event.target.value as ApplicationStatus)
                      }
                      className="mt-3 w-full rounded-lg border border-border bg-secondary px-2 py-1 text-xs disabled:opacity-50"
                    >
                      {APPLICATION_STATUSES.map((option) => (
                        <option key={option} value={option}>
                          Move to {option}
                        </option>
                      ))}
                    </select>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
