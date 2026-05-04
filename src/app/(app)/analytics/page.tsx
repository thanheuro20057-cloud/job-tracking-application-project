"use client";

import { useEffect, useState } from "react";

type AnalyticsData = {
  total: number;
  interviews: number;
  offers: number;
  rejected: number;
  thisWeek: number;
  weeklyActivity: Array<{ label: string; count: number }>;
  avgResponseDays: number | null;
};

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then(({ data }) => { if (active) { setData(data); setIsLoading(false); } })
      .catch(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  const applied = data?.total ?? 0;
  const interviews = data?.interviews ?? 0;
  const offers = data?.offers ?? 0;
  const toInterview = applied > 0 ? Math.round((interviews / applied) * 100) : 0;
  const toOffer = interviews > 0 ? Math.round((offers / interviews) * 100) : 0;
  const weekly = data?.weeklyActivity ?? Array.from({ length: 4 }, (_, i) => ({ label: `Week ${i + 1}`, count: 0 }));
  const maxWeekly = Math.max(...weekly.map((w) => w.count), 1);

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Performance overview</p>
          <h1 className="text-3xl font-semibold font-[var(--font-space-grotesk)]">Analytics</h1>
          <p className="text-sm text-muted-foreground">Track conversion, momentum, and weekly activity.</p>
        </div>
      </section>

      <section className="rounded-[26px] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Conversion funnel</h2>
        {isLoading ? (
          <div className="mt-6 space-y-4 animate-pulse">
            {[100, 60, 20].map((w, i) => (
              <div key={i} className="h-10 rounded-2xl bg-secondary" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Applied</span>
                <span className="font-semibold text-foreground">{applied} (100%)</span>
              </div>
              <div className="h-10 rounded-2xl border border-border bg-secondary" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Interview</span>
                <span className="font-semibold text-foreground">{interviews} ({toInterview}%)</span>
              </div>
              <div className="h-10 rounded-2xl border border-border bg-[#efe2ff]">
                <div className="h-full rounded-2xl bg-[#d4b6ff] transition-all" style={{ width: `${toInterview}%` }} />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Offer</span>
                <span className="font-semibold text-foreground">{offers} ({toOffer}%)</span>
              </div>
              <div className="h-10 rounded-2xl border border-border bg-[#e1f4ea]">
                <div className="h-full rounded-2xl bg-[#bfe6d1] transition-all" style={{ width: `${toOffer}%` }} />
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-[26px] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Applications per week</h2>
        <div className="mt-6 space-y-4">
          {weekly.map((week) => (
            <div key={week.label} className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{week.label}</span>
                <span>{week.count}</span>
              </div>
              <div className="h-6 rounded-2xl border border-border bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-2xl bg-primary transition-all"
                  style={{ width: `${Math.round((week.count / maxWeekly) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[22px] border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.26em] text-muted-foreground">Response rate</p>
          <p className="mt-3 text-2xl font-semibold">{isLoading ? "—" : `${toInterview}%`}</p>
          <p className="mt-1 text-xs text-muted-foreground">Applications &rarr; Interview</p>
        </div>
        <div className="rounded-[22px] border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.26em] text-muted-foreground">Offer rate</p>
          <p className="mt-3 text-2xl font-semibold">{isLoading ? "—" : `${toOffer}%`}</p>
          <p className="mt-1 text-xs text-muted-foreground">Interview &rarr; Offer</p>
        </div>
        <div className="rounded-[22px] border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.26em] text-muted-foreground">Avg. response time</p>
          <p className="mt-3 text-2xl font-semibold">
            {isLoading ? "—" : data?.avgResponseDays != null ? `${data.avgResponseDays}d` : "N/A"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Applied &rarr; Interview</p>
        </div>
      </section>

      <section className="rounded-[26px] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Insights</h2>
        <div className="mt-4 space-y-3 text-sm text-muted-foreground">
          {isLoading ? (
            <div className="rounded-2xl border border-border/70 bg-secondary px-4 py-3 animate-pulse h-10" />
          ) : applied === 0 ? (
            <div className="rounded-2xl border border-border/70 bg-secondary px-4 py-3">
              No applications yet. Add your first one to start tracking progress.
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-border/70 bg-secondary px-4 py-3">
                You have submitted {applied} application{applied !== 1 ? "s" : ""} total, with {data?.thisWeek ?? 0} in the last 7 days.
              </div>
              {toInterview > 0 && (
                <div className="rounded-2xl border border-border/70 bg-secondary px-4 py-3">
                  Your response rate is {toInterview}% — stay consistent with follow-ups.
                </div>
              )}
              {offers > 0 && (
                <div className="rounded-2xl border border-border/70 bg-secondary px-4 py-3">
                  {offers} offer{offers !== 1 ? "s" : ""} in play. Consider preparing negotiation notes.
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
