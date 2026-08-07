import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ToastProvider } from "@/components/Toast";
import LogoutButton from "./LogoutButton";
import NavLinks from "./NavLinks";

/**
 * Everything under this layout is per-user and reads the request's session
 * cookie, so it must be rendered per request. Without this, Next tries to
 * prerender these routes at build time, where there is no session (and, in a
 * misconfigured environment, no Supabase client) — which failed the build.
 */
export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const displayName = user.user_metadata?.full_name as string | undefined;
  const initials = displayName
    ? displayName
        .split(" ")
        .map((part: string) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : user.email?.slice(0, 2).toUpperCase() ?? "??";
  const shortEmail = user.email ?? "";

  return (
    <ToastProvider>
      <div className="min-h-screen bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
        >
          Skip to content
        </a>

        <header className="sticky top-0 z-30 border-b border-border/70 bg-card/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
            <a href="/dashboard" className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
                JT
              </div>
              <span className="font-display text-lg font-semibold">Job Tracker</span>
            </a>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card/70 px-3 py-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm font-semibold">
                  {initials}
                </div>
                <div className="hidden text-left text-xs sm:block">
                  <div className="font-semibold">{displayName ?? shortEmail}</div>
                  {displayName ? (
                    <div className="text-muted-foreground">{shortEmail}</div>
                  ) : null}
                </div>
              </div>
              <LogoutButton />
            </div>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-6xl gap-6 px-6 py-6">
          <aside className="hidden w-56 shrink-0 flex-col gap-4 rounded-card border border-border bg-card p-4 md:flex">
            <div className="text-xs uppercase tracking-[0.28em] text-muted-foreground">
              Workspace
            </div>
            <NavLinks />
            <div className="rounded-2xl border border-border/70 bg-secondary p-4 text-xs text-muted-foreground">
              Track follow-ups, convert interviews, and plan the next move.
            </div>
          </aside>

          <main id="main-content" className="min-w-0 flex-1 pb-28 md:pb-16">
            {children}
          </main>
        </div>

        <nav
          aria-label="Primary"
          className="fixed bottom-4 left-1/2 z-30 flex w-[92%] -translate-x-1/2 justify-between rounded-2xl border border-border bg-card/95 px-5 py-3 text-xs font-semibold shadow-[0_14px_40px_rgba(16,20,24,0.18)] md:hidden"
        >
          <NavLinks variant="bar" />
        </nav>
      </div>
    </ToastProvider>
  );
}
