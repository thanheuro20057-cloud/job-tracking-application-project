"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type AnalyticsData = {
  total: number;
  interviews: number;
  offers: number;
  rejected: number;
  thisWeek: number;
  upcomingInterviews: Array<{ interview_date: string; interview_time?: string; company?: string; role?: string }>;
  upcomingFollowUps: Array<{ next_follow_up: string; company?: string }>;
};

type RecentApp = {
  id: string;
  company: string;
  role: string;
  status: string;
  createdAt: string;
};

const statusStyles: Record<string, string> = {
  Applied: "bg-secondary text-foreground",
  Interview: "bg-[#efe2ff] text-[#5f31a4]",
  Offer: "bg-[#e1f4ea] text-[#1f6b4a]",
  Rejected: "bg-[#fde7e5] text-[#9b2c2c]",
};

const statIcons = {
  total: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  interviews: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 9h16" />
    </svg>
  ),
  offers: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  ),
  rejected: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" />
    </svg>
  ),
  week: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M4 12a8 8 0 1 0 8-8" /><path d="M12 7v5l3 2" />
    </svg>
  ),
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function daysUntil(dateStr: string) {
  const diff = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff < 0) return `${Math.abs(diff)}d ago`;
  return `In ${diff} days`;
}

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [recent, setRecent] = useState<RecentApp[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [analyticsRes, appsRes] = await Promise.all([
        fetch("/api/analytics", { cache: "no-store" }),
        fetch("/api/applications", { cache: "no-store" }),
      ]);
      if (!active) return;
      if (analyticsRes.ok) {
        const { data } = await analyticsRes.json();
        setAnalytics(data);
      }
      if (appsRes.ok) {
        const { data } = await appsRes.json();
        setRecent((data as RecentApp[]).slice(0, 5));
      }
      setIsLoading(false);
    };
    load();
    return () => { active = false; };
  }, []);

  const stats = analytics
    ? [
        { label: "Total", value: String(analytics.total), helper: "Applications", icon: statIcons.total, accent: "bg-secondary text-foreground" },
        { label: "Interviews", value: String(analytics.interviews), helper: "In progress", icon: statIcons.interviews, accent: "bg-[#efe2ff] text-[#5f31a4]" },
        { label: "Offers", value: String(analytics.offers), helper: "Received", icon: statIcons.offers, accent: "bg-[#e1f4ea] text-[#1f6b4a]" },
        { label: "Rejected", value: String(analytics.rejected), helper: "Declined", icon: statIcons.rejected, accent: "bg-[#fde7e5] text-[#9b2c2c]" },
        { label: "This week", value: String(analytics.thisWeek), helper: "Submitted", icon: statIcons.week, accent: "bg-[#d7e5f7] text-[#1e3a8a]" },
      ]
    : [];

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Job application tracker</p>
          <h1 className="text-3xl font-semibold font-[var(--font-space-grotesk)]">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of your job search progress.</p>
        </div>
        <Link href="/applications/new" className="rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_24px_rgba(16,20,24,0.2)]">
          Add application
        </Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="rounded-[22px] border border-border bg-card p-4 shadow-[0_12px_32px_rgba(16,20,24,0.08)] animate-pulse">
                <div className="h-4 w-16 rounded bg-secondary" />
                <div className="mt-3 h-7 w-10 rounded bg-secondary" />
              </div>
            ))
          : stats.map((stat) => (
              <div key={stat.label} className="rounded-[22px] border border-border bg-card p-4 shadow-[0_12px_32px_rgba(16,20,24,0.08)]">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.26em] text-muted-foreground">
                  <span>{stat.label}</span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full ${stat.accent}`}>{stat.icon}</span>
                </div>
                <p className="mt-3 text-2xl font-semibold">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stat.helper}</p>
              </div>
            ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[26px] border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent applications</h2>
            <Link className="text-sm font-medium text-muted-foreground" href="/applications">View all</Link>
          </div>
          <div className="mt-4 divide-y divide-border/70">
            {isLoading ? (
              <p className="py-4 text-sm text-muted-foreground">Loading...</p>
            ) : recent.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No applications yet. <Link href="/applications/new" className="font-medium text-foreground underline">Add one</Link>.</p>
            ) : (
              recent.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                  <div>
                    <p className="text-sm font-semibold">{item.company}</p>
                    <p className="text-xs text-muted-foreground">{item.role}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[item.status] || "bg-secondary text-foreground"}`}>
                      {item.status}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatDate(item.createdAt)}</span>
                    <Link className="rounded-full border border-border px-3 py-1 text-xs font-semibold" href={`/applications/${item.id}`}>
                      View
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[26px] border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Upcoming follow-ups</h2>
              <Link className="text-xs font-semibold text-muted-foreground" href="/applications">See all</Link>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              {isLoading ? (
                <p className="text-xs text-muted-foreground">Loading...</p>
              ) : !analytics || analytics.upcomingFollowUps.length === 0 ? (
                <p className="text-xs text-muted-foreground">No upcoming follow-ups.</p>
              ) : (
                analytics.upcomingFollowUps.slice(0, 3).map((item, i) => (
                  <div key={i} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-secondary px-4 py-3">
                    <div>
                      <p className="font-semibold">{item.company ?? "—"}</p>
                      <p className="mt-1 text-xs font-medium">{item.next_follow_up}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-[26px] border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Upcoming interviews</h2>
            <div className="mt-4 space-y-3 text-sm">
              {isLoading ? (
                <p className="text-xs text-muted-foreground">Loading...</p>
              ) : !analytics || analytics.upcomingInterviews.length === 0 ? (
                <p className="text-xs text-muted-foreground">No upcoming interviews.</p>
              ) : (
                analytics.upcomingInterviews.slice(0, 3).map((item, i) => (
                  <div key={i} className="rounded-2xl border border-border/70 bg-white/80 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-semibold">{item.company ?? "—"}</p>
                      <span className="rounded-full bg-[#efe2ff] px-3 py-1 text-xs font-medium text-[#5f31a4]">
                        {daysUntil(item.interview_date)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.role ?? ""}</p>
                    <p className="mt-2 text-xs font-medium">
                      {item.interview_date}{item.interview_time ? ` - ${item.interview_time}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
