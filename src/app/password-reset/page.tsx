"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function PasswordResetPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const supabase = createClient();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
    });
    setIsLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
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
              <h1 className="text-3xl font-semibold font-[var(--font-space-grotesk)]">Reset password</h1>
              <p className="text-sm text-muted-foreground">Enter your email to receive a reset link.</p>
            </div>
          </div>

          <section className="rounded-[28px] border border-border/80 bg-card p-6 shadow-[0_18px_50px_rgba(16,20,24,0.12)] sm:p-8">
            {sent ? (
              <div className="space-y-4 text-center">
                <p className="text-lg font-semibold">Email sent</p>
                <p className="text-sm text-muted-foreground">
                  Check <strong>{email}</strong> for a password reset link.
                </p>
                <Link href="/login" className="inline-block rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
                  Back to sign in
                </Link>
              </div>
            ) : (
              <form className="space-y-6" onSubmit={handleSubmit}>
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

                {error ? (
                  <p className="rounded-2xl border border-border bg-[#fde7e5] px-4 py-3 text-sm text-[#9b2c2c]">{error}</p>
                ) : null}

                <button
                  className="flex w-full items-center justify-center rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_24px_rgba(16,20,24,0.2)] transition hover:translate-y-[-1px] hover:shadow-[0_18px_32px_rgba(16,20,24,0.22)] disabled:opacity-60"
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? "Sending..." : "Send reset link"}
                </button>

                <p className="text-center text-sm text-muted-foreground">
                  Remembered your password?{" "}
                  <Link className="font-medium text-foreground hover:underline" href="/login">
                    Back to sign in
                  </Link>
                </p>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
