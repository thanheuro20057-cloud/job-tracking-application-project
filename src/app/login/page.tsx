"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  // proxy.ts records where an unauthenticated visitor was headed.
  const nextParam = searchParams.get("next");
  const destination = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
    ? nextParam
    : "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    errorParam === "auth_callback_failed" ? "Authentication failed. Please try again." : ""
  );
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setIsLoading(false);
      return;
    }
    router.push(destination);
    router.refresh();
  };

  const handleGoogle = async () => {
    setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
      },
    });
    if (error) setError(error.message);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#f2ddc1] blur-3xl opacity-70" />
        <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-[#d7e5f7] blur-3xl opacity-70" />
        <div className="absolute inset-x-0 top-24 h-px bg-gradient-to-r from-transparent via-black/15 to-transparent" />
      </div>

      <main className="mx-auto flex min-h-screen w-full max-w-lg items-center px-6 py-12">
        <div className="w-full space-y-8">
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_12px_30px_rgba(16,20,24,0.18)]">
              <span className="text-xl font-semibold tracking-tight font-[var(--font-space-grotesk)]">JT</span>
            </div>
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Job Application Tracker</p>
              <h1 className="text-3xl font-semibold font-[var(--font-space-grotesk)]">Welcome back</h1>
              <p className="text-sm text-muted-foreground">Sign in to manage applications, follow-ups, and insights.</p>
            </div>
          </div>

          <section className="rounded-[28px] border border-border/80 bg-card p-6 shadow-[0_18px_50px_rgba(16,20,24,0.12)] sm:p-8">
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-4">
                <label className="block text-sm font-medium">
                  Email address
                  <input
                    className="mt-2 w-full rounded-2xl border border-border bg-white/80 px-4 py-3 text-sm outline-none transition focus:border-black/40 focus:ring-2 focus:ring-black/10"
                    type="email"
                    placeholder="you@company.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
                <label className="block text-sm font-medium">
                  Password
                  <input
                    className="mt-2 w-full rounded-2xl border border-border bg-white/80 px-4 py-3 text-sm outline-none transition focus:border-black/40 focus:ring-2 focus:ring-black/10"
                    type="password"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </label>
              </div>

              <div className="flex justify-end text-sm">
                <Link className="font-medium text-foreground hover:underline" href="/password-reset">
                  Forgot password?
                </Link>
              </div>

              {error ? (
                <p className="rounded-2xl border border-border bg-[#fde7e5] px-4 py-3 text-sm text-[#9b2c2c]">{error}</p>
              ) : null}

              <button
                className="flex w-full items-center justify-center rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_24px_rgba(16,20,24,0.2)] transition hover:translate-y-[-1px] hover:shadow-[0_18px_32px_rgba(16,20,24,0.22)] disabled:opacity-60"
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Sign in"}
              </button>

              <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                Or continue with
                <span className="h-px flex-1 bg-border" />
              </div>

              <button
                type="button"
                onClick={handleGoogle}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-border bg-white px-4 py-3 text-sm font-medium text-foreground transition hover:bg-secondary"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                  <path fill="#4285F4" d="M23.5 12.27c0-.81-.07-1.38-.22-1.98H12v3.75h6.63c-.13 1.04-.83 2.6-2.39 3.66l-.02.12 3.57 2.77.25.02c2.26-2.1 3.56-5.19 3.56-8.34z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.79-2.93c-1.01.7-2.37 1.19-4.16 1.19-3.18 0-5.88-2.1-6.85-5l-.11.01-3.69 2.85-.04.11C3.29 21.02 7.36 24 12 24z" />
                  <path fill="#FBBC05" d="M5.15 14.35c-.26-.78-.41-1.61-.41-2.47s.15-1.69.4-2.47l-.01-.12-3.73-2.9-.12.06A11.97 11.97 0 000 11.88c0 1.95.47 3.78 1.29 5.4l3.86-2.93z" />
                  <path fill="#EA4335" d="M12 4.65c2.26 0 3.78.98 4.65 1.8l3.39-3.3C17.95 1.19 15.24 0 12 0 7.36 0 3.29 2.98 1.29 6.6l3.86 2.93c.97-2.9 3.67-4.88 6.85-4.88z" />
                </svg>
                Continue with Google
              </button>

              <p className="text-center text-sm text-muted-foreground">
                New here?{" "}
                <Link className="font-medium text-foreground hover:underline" href="/signup">
                  Create an account
                </Link>
              </p>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
