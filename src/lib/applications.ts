import { ApiError } from "@/lib/errors";

/**
 * Domain rules shared by the API routes and the UI: the canonical status list,
 * row <-> DTO mapping, and input validation. Keeping this in one module stops
 * the server and client drifting apart on field names, which was the cause of
 * several fields silently rendering as "N/A".
 */

export const APPLICATION_STATUSES = [
  "Saved",
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const DEFAULT_STATUS: ApplicationStatus = "Applied";

/** Statuses that mean "no further action expected". */
export const CLOSED_STATUSES: ApplicationStatus[] = ["Rejected", "Withdrawn"];

export type ApplicationDTO = {
  id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  location: string | null;
  salary: string | null;
  contactName: string | null;
  contactEmail: string | null;
  source: string | null;
  createdAt: string;
  updatedAt: string | null;
  dateApplied: string | null;
  nextFollowUp: string | null;
  notes: string | null;
  jobUrl: string | null;
  interviewDate: string | null;
  interviewTime: string | null;
  resumeUrl: string | null;
  coverLetterUrl: string | null;
};

/** Columns selected for list/detail reads. Explicit so new columns are deliberate. */
export const APPLICATION_COLUMNS =
  "id, company, role, status, location, salary, contact_name, contact_email, source, " +
  "created_at, updated_at, date_applied, next_follow_up, notes, job_url, " +
  "interview_date, interview_time, resume_url, cover_letter_url";

type Row = Record<string, unknown>;

const str = (value: unknown): string => (typeof value === "string" ? value : "");
const nullableStr = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

/**
 * Accepts `unknown` because the Supabase client is untyped here: a string
 * `select()` widens rows to a union that includes an error shape, which does not
 * satisfy an index signature. Every field is read defensively below.
 */
export function mapApplicationRow(input: unknown): ApplicationDTO {
  const row = (input ?? {}) as Row;
  return {
    id: str(row.id),
    company: str(row.company),
    role: str(row.role),
    status: normalizeStatus(row.status),
    location: nullableStr(row.location),
    salary: nullableStr(row.salary),
    contactName: nullableStr(row.contact_name),
    contactEmail: nullableStr(row.contact_email),
    source: nullableStr(row.source),
    createdAt: str(row.created_at),
    updatedAt: nullableStr(row.updated_at),
    dateApplied: nullableStr(row.date_applied),
    nextFollowUp: nullableStr(row.next_follow_up),
    notes: nullableStr(row.notes),
    jobUrl: nullableStr(row.job_url),
    interviewDate: nullableStr(row.interview_date),
    interviewTime: nullableStr(row.interview_time),
    resumeUrl: nullableStr(row.resume_url),
    coverLetterUrl: nullableStr(row.cover_letter_url),
  };
}

function normalizeStatus(value: unknown): ApplicationStatus {
  const candidate = str(value);
  return (APPLICATION_STATUSES as readonly string[]).includes(candidate)
    ? (candidate as ApplicationStatus)
    : DEFAULT_STATUS;
}

/** Maps a camelCase DTO field to its snake_case column. */
const COLUMN_BY_FIELD: Record<string, string> = {
  company: "company",
  role: "role",
  status: "status",
  location: "location",
  salary: "salary",
  contactName: "contact_name",
  contactEmail: "contact_email",
  source: "source",
  dateApplied: "date_applied",
  nextFollowUp: "next_follow_up",
  notes: "notes",
  jobUrl: "job_url",
  interviewDate: "interview_date",
  interviewTime: "interview_time",
  resumeUrl: "resume_url",
  coverLetterUrl: "cover_letter_url",
};

const DATE_FIELDS = new Set(["dateApplied", "nextFollowUp", "interviewDate"]);
const MAX_TEXT = 2000;
const MAX_SHORT = 200;

function assertShortText(field: string, value: string, max = MAX_SHORT) {
  if (value.length > max) {
    throw new ApiError(
      "validation_failed",
      `${field} must be ${max} characters or fewer.`
    );
  }
}

function normalizeUrl(field: string, value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  // Accept bare domains typed by hand; reject anything that isn't http(s).
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new ApiError("validation_failed", `${field} must be a valid URL.`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ApiError("validation_failed", `${field} must be an http or https URL.`);
  }
  return parsed.toString();
}

/**
 * Resume and cover letter columns hold a *storage path* (`<user-id>/<file>`),
 * not a public URL — the documents bucket is private and the app mints
 * short-lived signed URLs on demand. Full URLs are still accepted so rows
 * written before the bucket was locked down keep working.
 */
function normalizeDocumentRef(field: string, value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    return normalizeUrl(field, trimmed);
  }

  if (trimmed.includes("..") || trimmed.startsWith("/")) {
    throw new ApiError("validation_failed", `${field} is not a valid document reference.`);
  }
  if (!/^[A-Za-z0-9._\-/]+$/.test(trimmed)) {
    throw new ApiError("validation_failed", `${field} contains unsupported characters.`);
  }
  return trimmed;
}

function normalizeDate(field: string, value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new ApiError("validation_failed", `${field} must be a date (YYYY-MM-DD).`);
  }
  if (Number.isNaN(new Date(`${trimmed}T00:00:00Z`).getTime())) {
    throw new ApiError("validation_failed", `${field} is not a real date.`);
  }
  return trimmed;
}

function normalizeTime(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    throw new ApiError("validation_failed", "interviewTime must be HH:MM.");
  }
  return trimmed.slice(0, 5);
}

function coerceString(field: string, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  throw new ApiError("validation_failed", `${field} must be text.`);
}

/**
 * Validates and converts an incoming payload into a column patch.
 * `mode: "create"` requires company + role; `mode: "update"` only touches
 * fields actually present in the body.
 */
export function buildApplicationPatch(
  body: Record<string, unknown>,
  mode: "create" | "update"
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};

  for (const [field, column] of Object.entries(COLUMN_BY_FIELD)) {
    const present = Object.prototype.hasOwnProperty.call(body, field);
    if (!present) continue;

    const raw = coerceString(field, body[field]).trim();

    if (field === "status") {
      if (!raw) continue;
      if (!(APPLICATION_STATUSES as readonly string[]).includes(raw)) {
        throw new ApiError(
          "validation_failed",
          `status must be one of: ${APPLICATION_STATUSES.join(", ")}.`
        );
      }
      patch[column] = raw;
      continue;
    }

    if (DATE_FIELDS.has(field)) {
      patch[column] = normalizeDate(field, raw);
      continue;
    }

    if (field === "interviewTime") {
      patch[column] = normalizeTime(raw);
      continue;
    }

    if (field === "jobUrl") {
      const normalized = normalizeUrl(field, raw);
      patch[column] = normalized || null;
      continue;
    }

    if (field === "resumeUrl" || field === "coverLetterUrl") {
      patch[column] = normalizeDocumentRef(field, raw);
      continue;
    }

    if (field === "contactEmail") {
      if (raw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
        throw new ApiError("validation_failed", "contactEmail must be a valid email.");
      }
      patch[column] = raw || null;
      continue;
    }

    if (field === "notes") {
      assertShortText("notes", raw, MAX_TEXT);
      patch[column] = raw || null;
      continue;
    }

    assertShortText(field, raw);

    if (field === "company" || field === "role") {
      // Required columns are NOT NULL — never write an empty string.
      if (!raw) {
        throw new ApiError("validation_failed", `${field} cannot be empty.`);
      }
      patch[column] = raw;
      continue;
    }

    patch[column] = raw || null;
  }

  if (mode === "create") {
    if (!patch.company) {
      throw new ApiError("validation_failed", "company is required.");
    }
    if (!patch.role) {
      throw new ApiError("validation_failed", "role is required.");
    }
    if (!patch.status) {
      patch.status = DEFAULT_STATUS;
    }
    // Recording an application implies you applied today unless told otherwise.
    if (patch.date_applied === undefined && patch.status !== "Saved") {
      patch.date_applied = new Date().toISOString().slice(0, 10);
    }
  }

  if (mode === "update" && Object.keys(patch).length === 0) {
    throw new ApiError("bad_request", "No updatable fields were provided.");
  }

  return patch;
}

/** The date a search "started" for an application: explicit date, else creation. */
export function effectiveAppliedDate(app: {
  dateApplied: string | null;
  createdAt: string;
}): string {
  return app.dateApplied ?? app.createdAt.slice(0, 10);
}

export function isFollowUpOverdue(
  app: { nextFollowUp: string | null; status: ApplicationStatus },
  today = new Date().toISOString().slice(0, 10)
): boolean {
  if (!app.nextFollowUp) return false;
  if (CLOSED_STATUSES.includes(app.status)) return false;
  return app.nextFollowUp < today;
}
