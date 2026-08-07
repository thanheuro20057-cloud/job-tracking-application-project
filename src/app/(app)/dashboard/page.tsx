"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  type AnalyticsData,
  type Application,
  getAnalytics,
  getApplications,
} from "@/lib/api";
import { formatDate, formatTime, relativeDay } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import { EmptyState, ErrorState } from "@/components/States";

const statIcons = {
  total: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  interviews: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 9h16" />
    </svg>
  ),
  offers: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  ),
  active: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M12 3v18M3 12h18" />
    </svg>
  ),
  week: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 12a8 8 0 1 0 8-8" /><path d="M12 7v5l3 2" />
    </svg>
  ),
};

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [recent, setRecent] = useState<Application[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      // Both must succeed for the page to be meaningful, so surface either failure.
      const [analyticsData, page] = await Promise.all([
        getAnalytics(),
        getApplications({ limit: 5, sort: "recent" }),
      ]);
      setAnalytics(analyticsData);
      setRecent(page.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your dashboard."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = analytics
    ? [
        { label: "Total", value: analytics.total, helper: "Applications", icon: statIcons.total, accent: "bg-secondary text-foreground" },
        { label: "Active", value: analytics.active, helper: "Still in play", icon: statIcons.active, accent: "bg-status-saved text-status-saved-foreground" },
        { label: "Interviews", value: analytics.interviews, helper: "In progress", icon: statIcons.interviews, accent: "bg-status-interview text-status-interview-foreground" },
        { label: "Offers", value: analytics.offers, helper: "Received", icon: statIcons.offers, accent: "bg-status-offer text-status-offer-foreground" },
        { label: "This week", value: analytics.thisWeek, helper: "Submitted", icon: statIcons.week, accent: "bg-muted text-foreground" },
      ]
    : [];

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Job application tracker
          </p>
          <h1 className="font-display text-3xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Overview of your job search progress.
          </p>
        </div>
        <Link
          href="/applications/new"
          className="rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_24px_rgba(16,20,24,0.2)]"
        >
          Add application
        </Link>
      </section>

      {error ? <ErrorState message={error} onRetry={load} isRetrying={isLoading} /> : null}

      {analytics && analytics.overdueFollowUps.length > 0 ? (
        <section className="rounded-card border border-border bg-status-rejected p-5">
          <h2 className="text-sm font-semibold text-status-rejected-foreground">
            {analytics.overdueFollowUps.length} overdue follow-up
            {analytics.overdueFollowUps.length === 1 ? "" : "s"}
          </h2>
          <ul className="mt-3 space-y-2">
            {analytics.overdueFollowUps.slice(0, 3).map((item) => (
              <li key={item.id}>
                <Link
                  href={`/applications/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card px-4 py-2.5 text-sm"
                >
                  <span className="font-semibold">
                    {item.company} — {item.role}
                  </span>
                  <span className="text-xs font-medium text-status-rejected-foreground">
                    Due {relativeDay(item.nextFollowUp).toLowerCase()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {isLoading && !analytics
          ? Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse rounded-[22px] border border-border bg-card p-4"
              >
                <div className="h-4 w-16 rounded bg-secondary" />
                <div className="mt-3 h-7 w-10 rounded bg-secondary" />
              </div>
            ))
          : stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-[22px] border border-border bg-card p-4 shadow-[0_12px_32px_rgba(16,20,24,0.08)]"
              >
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.26em] text-muted-foreground">
                  <span>{stat.label}</span>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${stat.accent}`}
                  >
                    {stat.icon}
                  </span>
                </div>
                <p className="mt-3 text-2xl font-semibold">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stat.helper}</p>
              </div>
            ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-card border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent applications</h2>
            <Link className="text-sm font-medium text-muted-foreground" href="/applications">
              View all
            </Link>
          </div>
          <div className="mt-4 divide-y divide-border/70">
            {isLoading && recent.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">Loading…</p>
            ) : recent.length === 0 ? (
              <div className="py-4">
                <EmptyState
                  title="Nothing tracked yet"
                  message="Add your first application and the dashboard fills in automatically."
                  actionLabel="Add application"
                  actionHref="/applications/new"
                />
              </div>
            ) : (
              recent.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.company}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.role}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={item.status} />
                    <span className="text-xs text-muted-foreground">
                      {formatDate(item.dateApplied ?? item.createdAt)}
                    </span>
                    <Link
                      className="rounded-full border border-border px-3 py-1 text-xs font-semibold"
                      href={`/applications/${item.id}`}
                    >
                      View
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-card border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Upcoming follow-ups</h2>
            <div className="mt-4 space-y-3 text-sm">
              {isLoading && !analytics ? (
                <p className="text-xs text-muted-foreground">Loading…</p>
              ) : !analytics || analytics.upcomingFollowUps.length === 0 ? (
                <p className="text-xs text-muted-foreground">No upcoming follow-ups.</p>
              ) : (
                analytics.upcomingFollowUps.slice(0, 4).map((item) => (
                  <Link
                    key={item.id}
                    href={`/applications/${item.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary px-4 py-3 transition hover:bg-muted"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{item.company}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.role}</p>
                    </div>
                    <span className="text-xs font-medium">
                      {relativeDay(item.nextFollowUp)}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="rounded-card border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Upcoming interviews</h2>
            <div className="mt-4 space-y-3 text-sm">
              {isLoading && !analytics ? (
                <p className="text-xs text-muted-foreground">Loading…</p>
              ) : !analytics || analytics.upcomingInterviews.length === 0 ? (
                <p className="text-xs text-muted-foreground">No upcoming interviews.</p>
              ) : (
                analytics.upcomingInterviews.slice(0, 4).map((item) => (
                  <Link
                    key={item.id}
                    href={`/applications/${item.id}`}
                    className="block rounded-2xl border border-border/70 bg-card px-4 py-3 transition hover:bg-secondary"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="truncate font-semibold">{item.company}</p>
                      <span className="rounded-full bg-status-interview px-3 py-1 text-xs font-medium text-status-interview-foreground">
                        {relativeDay(item.interviewDate)}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{item.role}</p>
                    <p className="mt-2 text-xs font-medium">
                      {formatDate(item.interviewDate)}
                      {item.interviewTime ? ` · ${formatTime(item.interviewTime)}` : ""}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
