"use client";

import { useCallback, useEffect, useState } from "react";
import { type AnalyticsData, getAnalytics } from "@/lib/api";
import { APPLICATION_STATUSES } from "@/lib/applications";
import { statusClass } from "@/components/StatusBadge";
import { ErrorState } from "@/components/States";
import ExportButton from "@/components/ExportButton";

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      setData(await getAnalytics());
    } catch (err) {
      // The old version called r.json() without checking r.ok, so a 401 or a
      // 500 threw an unhandled error and the page rendered zeros forever.
      setError(err instanceof Error ? err.message : "Could not load analytics.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const applied = data?.total ?? 0;
  const interviews = data?.interviews ?? 0;
  const offers = data?.offers ?? 0;
  const toInterview = applied > 0 ? Math.round((interviews / applied) * 100) : 0;
  const toOffer = interviews > 0 ? Math.round((offers / interviews) * 100) : 0;
  const weekly =
    data?.weeklyActivity ?? Array.from({ length: 8 }, (_, i) => ({ label: `${i}`, count: 0 }));
  const maxWeekly = Math.max(...weekly.map((week) => week.count), 1);

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Performance overview
          </p>
          <h1 className="font-display text-3xl font-semibold">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Track conversion, momentum, and which sources actually work.
          </p>
        </div>
          <ExportButton />
      </section>

      {error ? <ErrorState message={error} onRetry={load} isRetrying={isLoading} /> : null}

      <section className="grid gap-4 md:grid-cols-4">
        <Metric label="Response rate" value={isLoading ? "—" : `${toInterview}%`} helper="Applied → Interview" />
        <Metric label="Offer rate" value={isLoading ? "—" : `${toOffer}%`} helper="Interview → Offer" />
        <Metric
          label="Avg. response time"
          value={isLoading ? "—" : data?.avgResponseDays != null ? `${data.avgResponseDays}d` : "N/A"}
          helper="Applied → Interview"
        />
        <Metric
          label="Active streak"
          value={isLoading ? "—" : `${data?.longestStreakWeeks ?? 0}w`}
          helper="Consecutive weeks applying"
        />
      </section>

      <section className="rounded-card border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Conversion funnel</h2>
        {isLoading ? (
          <div className="mt-6 space-y-4">
            {[100, 60, 20].map((width, index) => (
              <div
                key={index}
                className="h-10 animate-pulse rounded-2xl bg-secondary"
                style={{ width: `${width}%` }}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-4 text-sm">
            <FunnelBar label="Applied" count={applied} percent={applied > 0 ? 100 : 0} tone="bg-muted" />
            <FunnelBar label="Interview" count={interviews} percent={toInterview} tone="bg-status-interview" />
            <FunnelBar label="Offer" count={offers} percent={toOffer} tone="bg-status-offer" />
          </div>
        )}
      </section>

      <section className="rounded-card border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Applications per week</h2>
        <p className="text-xs text-muted-foreground">Last 8 weeks, oldest first.</p>
        <div className="mt-6 flex h-40 items-end gap-2">
          {weekly.map((week, index) => (
            <div key={`${week.label}-${index}`} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-xs font-semibold">{week.count}</span>
              <div
                className="w-full rounded-t-lg bg-primary transition-all"
                style={{ height: `${Math.max(4, (week.count / maxWeekly) * 100)}%` }}
                title={`${week.label}: ${week.count}`}
              />
              <span className="text-center text-[10px] leading-tight text-muted-foreground">
                {week.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-card border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Pipeline by status</h2>
          <div className="mt-4 space-y-3">
            {APPLICATION_STATUSES.map((status) => {
              const count = data?.countByStatus?.[status] ?? 0;
              const percent = applied > 0 ? Math.round((count / applied) * 100) : 0;
              return (
                <div key={status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`rounded-full px-2.5 py-0.5 font-medium ${statusClass(status)}`}>
                      {status}
                    </span>
                    <span className="text-muted-foreground">
                      {count} · {percent}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-card border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Where applications come from</h2>
          {!data || data.bySource.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Add a source when creating an application to see which channels convert.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  <tr>
                    <th className="pb-2 font-semibold">Source</th>
                    <th className="pb-2 text-right font-semibold">Total</th>
                    <th className="pb-2 text-right font-semibold">Interviews</th>
                    <th className="pb-2 text-right font-semibold">Offers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {data.bySource.map((row) => (
                    <tr key={row.source}>
                      <td className="py-2 font-medium">{row.source}</td>
                      <td className="py-2 text-right">{row.total}</td>
                      <td className="py-2 text-right">{row.interviews}</td>
                      <td className="py-2 text-right">{row.offers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-card border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Insights</h2>
        <div className="mt-4 space-y-3 text-sm text-muted-foreground">
          {isLoading ? (
            <div className="h-10 animate-pulse rounded-2xl bg-secondary" />
          ) : applied === 0 ? (
            <Insight>No applications yet. Add your first one to start tracking progress.</Insight>
          ) : (
            <>
              <Insight>
                {applied} application{applied === 1 ? "" : "s"} total, {data?.thisWeek ?? 0} in
                the last 7 days, {data?.active ?? 0} still active.
              </Insight>
              {toInterview > 0 ? (
                <Insight>
                  Your response rate is {toInterview}% — {interviews} of {applied} reached an
                  interview.
                </Insight>
              ) : (
                <Insight>
                  No interviews yet. Consider following up on applications older than a week.
                </Insight>
              )}
              {(data?.overdueFollowUps.length ?? 0) > 0 ? (
                <Insight>
                  {data?.overdueFollowUps.length} follow-up
                  {data?.overdueFollowUps.length === 1 ? " is" : "s are"} overdue.
                </Insight>
              ) : null}
              {offers > 0 ? (
                <Insight>
                  {offers} offer{offers === 1 ? "" : "s"} in play. Prepare your negotiation notes.
                </Insight>
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <div className="rounded-[22px] border border-border bg-card p-5">
      <p className="text-xs uppercase tracking-[0.26em] text-muted-foreground">{label}</p>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
    </div>
  );
}

function FunnelBar({
  label,
  count,
  percent,
  tone,
}: {
  label: string;
  count: number;
  percent: number;
  tone: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="font-semibold text-foreground">
          {count} ({percent}%)
        </span>
      </div>
      <div className="h-10 overflow-hidden rounded-2xl border border-border bg-secondary">
        <div
          className={`h-full rounded-2xl transition-all ${tone}`}
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>
    </div>
  );
}

function Insight({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-secondary px-4 py-3">{children}</div>
  );
}
