# Job Application Tracker

Track job applications end-to-end: pipeline status, follow-ups, interviews,
documents, and analytics. Next.js 16 (App Router) + Supabase (Postgres, Auth,
Storage).

## Setup

Two steps. Both are required — the app tells you if either is missing.

**1. Environment variables**

```bash
cp .env.local.example .env.local
```

Fill in both values from Supabase → Project Settings → API:

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project API keys → `anon` / `public` |

**2. Database schema**

Paste `supabase/schema.sql` into the Supabase SQL editor and run it. It is
idempotent, so re-running it is safe and it also migrates older databases.

Then:

```bash
npm install
npm run dev
```

### Verifying setup

```bash
npm run check-env                       # before starting
curl http://localhost:3000/api/health   # while running
```

`npm run dev` runs `check-env` automatically and prints exactly what is missing.
If configuration is incomplete the app serves a `/setup` page with instructions
instead of failing — it never crashes with an opaque network error.

Deploying to Vercel? Set the same two variables under Project Settings →
Environment Variables for every environment. `npm run build` fails fast if they
are absent.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server (checks env first) |
| `npm run build` | Production build (fails if env is missing) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run verify` | Typecheck + lint |
| `npm run check-env` | Validate environment variables |

## Features

- **Pipeline tracking** — six statuses (Saved, Applied, Interview, Offer,
  Rejected, Withdrawn), changeable inline from the list, board, or detail view.
- **Table and board views** — board groups applications by status.
- **Server-side search, filter, sort, and pagination.**
- **Activity timeline** — status changes, edits, and document uploads are logged
  automatically; free-text notes can be appended per application.
- **Follow-up tracking** — overdue follow-ups are surfaced on the dashboard and
  highlighted in the list.
- **Analytics** — conversion funnel, weekly activity, average response time,
  pipeline breakdown, and conversion by source.
- **Documents** — private resume/cover-letter storage with short-lived signed
  URLs; 5 MB limit, PDF/DOC/DOCX/TXT only.
- **CSV export** of every application.
- **Auth** — email/password and Google OAuth, password reset, profile settings.

## Architecture notes

```
src/
  app/
    (app)/          Authenticated pages (force-dynamic; session-scoped)
    api/            JSON API routes
    setup/          Configuration diagnostics page
  components/       Shared UI (form, toasts, states, badges)
  lib/
    env.ts          Validated environment access
    errors.ts       ApiError — no imports, safe on both client and server
    http.ts         withApi / requireUser / JSON helpers (server only)
    api.ts          Browser API client (timeouts, retries, typed errors)
    applications.ts Domain rules: statuses, row mapping, validation
  proxy.ts          Request proxy (Next 16's renamed middleware)
```

Two invariants worth preserving:

1. **`proxy.ts` must never throw.** It runs before every request, so an
   exception there returns 500 for the entire site — which browsers report as
   "NetworkError when attempting to fetch resource". Every failure path degrades
   to `NextResponse.next()`.
2. **API routes always return JSON.** Every handler is wrapped in `withApi`,
   which converts any thrown error into `{ error, code }`. An HTML error page
   would make the client's `response.json()` fail with a confusing parse error.

Row Level Security is enforced in Postgres, so the `anon` key is safe to expose
to the browser. Every API route additionally scopes queries by `user_id`.
