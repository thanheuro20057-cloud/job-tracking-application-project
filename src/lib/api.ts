import type { ApplicationDTO, ApplicationStatus } from "@/lib/applications";
import type { ApplicationEventDTO } from "@/lib/events";

export type Application = ApplicationDTO;
export type ApplicationEvent = ApplicationEventDTO;

/**
 * Browser-side API client.
 *
 * Every call goes through `request()`, which guarantees three things the old
 * hand-rolled fetches did not:
 *
 *  1. A response that isn't JSON (an HTML error page, an empty body, a proxy
 *     interstitial) produces a clear message instead of a raw SyntaxError.
 *  2. Requests time out instead of hanging until the browser gives up with
 *     "NetworkError when attempting to fetch resource".
 *  3. Transient network failures and 5xx responses are retried with backoff,
 *     so a dev-server restart or a blipped connection self-heals.
 */

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }

  /** True when retrying later could plausibly succeed. */
  get isTransient(): boolean {
    return this.status === 0 || this.status >= 500;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isNotConfigured(): boolean {
    return this.code === "not_configured";
  }
}

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 3;

type RequestOptions = RequestInit & {
  timeoutMs?: number;
  /** Retries are only safe for idempotent verbs; defaults to true for GET. */
  retry?: boolean;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, retry, ...init } = options;
  const method = (init.method ?? "GET").toUpperCase();
  const shouldRetry = retry ?? method === "GET";
  const attempts = shouldRetry ? MAX_ATTEMPTS : 1;

  let lastError: ApiRequestError | null = null;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await performRequest<T>(path, init, timeoutMs);
    } catch (error) {
      const apiError =
        error instanceof ApiRequestError
          ? error
          : new ApiRequestError(
              error instanceof Error ? error.message : "Request failed.",
              0,
              "network_error"
            );

      lastError = apiError;

      if (!apiError.isTransient || attempt === attempts) break;

      // 300ms, 600ms — short enough to feel like a slow load, not a hang.
      await sleep(300 * attempt);
    }
  }

  throw lastError ?? new ApiRequestError("Request failed.", 0, "network_error");
}

async function performRequest<T>(
  path: string,
  init: RequestInit,
  timeoutMs: number
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiRequestError(
        "The server took too long to respond. Please try again.",
        0,
        "timeout"
      );
    }
    throw new ApiRequestError(
      "Could not reach the server. Check your connection and try again.",
      0,
      "network_error"
    );
  } finally {
    clearTimeout(timer);
  }

  const payload = await readJson(response);

  if (!response.ok) {
    const message =
      (typeof payload?.error === "string" && payload.error) ||
      defaultMessageForStatus(response.status);
    const code = typeof payload?.code === "string" ? payload.code : "http_error";
    throw new ApiRequestError(message, response.status, code);
  }

  if (payload === null || !("data" in payload)) {
    throw new ApiRequestError(
      "The server returned an unexpected response.",
      response.status,
      "malformed_response"
    );
  }

  return payload.data as T;
}

/**
 * Reads a response body as JSON, tolerating empty bodies and HTML error pages
 * rather than throwing an opaque SyntaxError.
 */
async function readJson(
  response: Response
): Promise<{ data?: unknown; error?: unknown; code?: unknown } | null> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return null;

  try {
    const text = await response.text();
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function defaultMessageForStatus(status: number): string {
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have permission to do that.";
  if (status === 404) return "That item could not be found.";
  if (status === 429) return "Too many requests. Please wait a moment.";
  if (status >= 500) return "The server ran into a problem. Please try again.";
  return "The request could not be completed.";
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export type ApplicationQuery = {
  status?: string;
  q?: string;
  sort?: "recent" | "oldest" | "company" | "status" | "followUp";
  limit?: number;
  offset?: number;
};

export type ApplicationPage = {
  items: Application[];
  total: number;
  limit: number;
  offset: number;
};

export function getApplications(query: ApplicationQuery = {}): Promise<ApplicationPage> {
  const params = new URLSearchParams();
  if (query.status && query.status !== "All") params.set("status", query.status);
  if (query.q) params.set("q", query.q);
  if (query.sort) params.set("sort", query.sort);
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.offset !== undefined) params.set("offset", String(query.offset));

  const suffix = params.toString();
  return request<ApplicationPage>(`/api/applications${suffix ? `?${suffix}` : ""}`);
}

export function getApplicationById(id: string): Promise<Application> {
  return request<Application>(`/api/applications/${encodeURIComponent(id)}`);
}

export type ApplicationInput = Partial<
  Omit<Application, "id" | "createdAt" | "updatedAt" | "status">
> & {
  company?: string;
  role?: string;
  status?: ApplicationStatus;
};

export function createApplication(data: ApplicationInput): Promise<Application> {
  return request<Application>("/api/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function updateApplication(
  id: string,
  data: ApplicationInput
): Promise<Application> {
  return request<Application>(`/api/applications/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function deleteApplication(id: string): Promise<Application> {
  return request<Application>(`/api/applications/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------

export function getApplicationEvents(id: string): Promise<ApplicationEvent[]> {
  return request<ApplicationEvent[]>(`/api/applications/${encodeURIComponent(id)}/events`);
}

export function addApplicationNote(id: string, text: string): Promise<ApplicationEvent> {
  return request<ApplicationEvent>(`/api/applications/${encodeURIComponent(id)}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export type UploadedDocument = { path: string; name: string; size: number };

export function uploadFile(
  file: File,
  type: "resume" | "cover_letter"
): Promise<UploadedDocument> {
  const form = new FormData();
  form.append("file", file);
  form.append("type", type);

  return request<UploadedDocument>("/api/upload", {
    method: "POST",
    body: form,
    // Uploads are slower than JSON calls and must not be retried (non-idempotent).
    timeoutMs: 60_000,
    retry: false,
  });
}

export function getDocumentUrl(path: string): Promise<{ url: string; expiresIn: number }> {
  return request<{ url: string; expiresIn: number }>(
    `/api/documents?path=${encodeURIComponent(path)}`
  );
}

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------

export type UpcomingInterview = {
  id: string;
  company: string;
  role: string;
  interviewDate: string;
  interviewTime: string | null;
};

export type UpcomingFollowUp = {
  id: string;
  company: string;
  role: string;
  nextFollowUp: string;
};

export type AnalyticsData = {
  total: number;
  active: number;
  interviews: number;
  offers: number;
  rejected: number;
  saved: number;
  withdrawn: number;
  applied: number;
  countByStatus: Record<ApplicationStatus, number>;
  thisWeek: number;
  weeklyActivity: Array<{ label: string; count: number }>;
  avgResponseDays: number | null;
  upcomingInterviews: UpcomingInterview[];
  upcomingFollowUps: UpcomingFollowUp[];
  overdueFollowUps: UpcomingFollowUp[];
  bySource: Array<{ source: string; total: number; interviews: number; offers: number }>;
  longestStreakWeeks: number;
};

export function getAnalytics(): Promise<AnalyticsData> {
  return request<AnalyticsData>("/api/analytics");
}
