/**
 * Error types shared by server routes and client-side validation.
 *
 * Kept in its own module with no imports: `src/lib/applications.ts` throws
 * `ApiError` and is imported by client components, so anything it pulls in ends
 * up in the browser bundle. When this lived in `http.ts` it dragged
 * `next/headers` and the server Supabase client into the client build, which
 * failed the production build outright.
 */

export type ApiErrorCode =
  | "unauthorized"
  | "not_found"
  | "bad_request"
  | "validation_failed"
  | "not_configured"
  | "upstream_error"
  | "internal_error";

export const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  not_found: 404,
  bad_request: 400,
  validation_failed: 422,
  not_configured: 503,
  upstream_error: 502,
  internal_error: 500,
};

/** Error type route handlers throw to produce a specific JSON response. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly details?: unknown;

  constructor(code: ApiErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.details = details;
  }
}
