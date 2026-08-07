import { readSupabaseEnv, SUPABASE_ANON_KEY_VAR, SUPABASE_URL_VAR } from "@/lib/env";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Setup required — Job Application Tracker",
};

export default function SetupPage() {
  const env = readSupabaseEnv();

  if (env.ok) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-center gap-6 px-6 py-12">
        <div className="rounded-[28px] border border-border bg-card p-8">
          <h1 className="text-2xl font-semibold">Configuration looks good</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Supabase environment variables are present and well-formed.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-block rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          >
            Go to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-center gap-6 px-6 py-12">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
          Job Application Tracker
        </p>
        <h1 className="text-3xl font-semibold">Setup required</h1>
        <p className="text-sm text-muted-foreground">
          The app cannot reach Supabase because its environment variables are not
          usable. Nothing is broken in the code — this is a one-time local setup step.
        </p>
      </div>

      <section className="rounded-[26px] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">What&apos;s wrong</h2>
        <ul className="mt-4 space-y-3">
          {env.problems.map((problem) => (
            <li
              key={problem.variable}
              className="rounded-2xl border border-border/70 bg-[#fde7e5] px-4 py-3 text-sm"
            >
              <p className="font-semibold text-[#9b2c2c]">
                {problem.variable} &mdash; {problem.reason}
              </p>
              <p className="mt-1 text-[#9b2c2c]/80">{problem.hint}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[26px] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">How to fix it</h2>
        <ol className="mt-4 space-y-4 text-sm text-muted-foreground">
          <li>
            <span className="font-semibold text-foreground">1.</span> Create a file
            named <code className="rounded bg-secondary px-1.5 py-0.5">.env.local</code>{" "}
            in the project root (next to{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5">package.json</code>).
          </li>
          <li>
            <span className="font-semibold text-foreground">2.</span> Paste this in and
            fill both values from{" "}
            <a
              className="font-medium text-foreground underline"
              href="https://supabase.com/dashboard/project/_/settings/api"
              target="_blank"
              rel="noreferrer"
            >
              Supabase → Project Settings → API
            </a>
            :
            <pre className="mt-2 overflow-x-auto rounded-2xl bg-primary px-4 py-3 text-xs text-primary-foreground">
              {`${SUPABASE_URL_VAR}=https://your-project-ref.supabase.co\n${SUPABASE_ANON_KEY_VAR}=your-anon-key`}
            </pre>
          </li>
          <li>
            <span className="font-semibold text-foreground">3.</span> Run the SQL in{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5">supabase/schema.sql</code>{" "}
            in the Supabase SQL editor to create the tables and policies.
          </li>
          <li>
            <span className="font-semibold text-foreground">4.</span> Restart the dev
            server. Next.js only reads{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5">.env.local</code> at
            startup, so a hot reload is not enough.
          </li>
        </ol>
        <p className="mt-6 rounded-2xl border border-border/70 bg-secondary px-4 py-3 text-xs text-muted-foreground">
          Deploying to Vercel? Set the same two variables under Project Settings →
          Environment Variables for every environment, then redeploy.
        </p>
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Machine-readable status:{" "}
        <Link className="underline" href="/api/health">
          /api/health
        </Link>
      </p>
    </main>
  );
}
