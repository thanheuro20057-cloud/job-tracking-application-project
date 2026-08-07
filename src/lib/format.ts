/**
 * Date and text formatting helpers.
 *
 * All date-only values in this app are plain `YYYY-MM-DD` strings. Passing one
 * straight to `new Date()` parses it as UTC midnight, which renders as the
 * *previous* day for anyone west of Greenwich — the reason follow-up dates
 * could appear a day early. These helpers parse into local time instead.
 */

const DAY_MS = 86_400_000;

/** Parses a `YYYY-MM-DD` string as local midnight. Returns null if unparseable. */
export function parseDay(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) {
    const fallback = new Date(value);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Today as `YYYY-MM-DD` in the viewer's own timezone. */
export function todayISO(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function formatDate(
  value: string | null | undefined,
  fallback = "—"
): string {
  const date = parseDay(value);
  if (!date) return fallback;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatShortDate(
  value: string | null | undefined,
  fallback = "—"
): string {
  const date = parseDay(value);
  if (!date) return fallback;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatDateTime(
  value: string | null | undefined,
  fallback = "—"
): string {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "Today", "Tomorrow", "In 5 days", "3 days ago". */
export function relativeDay(
  value: string | null | undefined,
  fallback = "—"
): string {
  const date = parseDay(value);
  if (!date) return fallback;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((date.getTime() - today.getTime()) / DAY_MS);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays > 0) return `In ${diffDays} days`;
  return `${Math.abs(diffDays)} days ago`;
}

/** Formats a 24-hour `HH:MM` string for display. */
export function formatTime(
  value: string | null | undefined,
  fallback = ""
): string {
  if (!value) return fallback;
  const match = /^(\d{2}):(\d{2})/.exec(value);
  if (!match) return value;
  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Extracts the original-ish filename from a storage path or URL. */
export function documentName(ref: string | null | undefined): string {
  if (!ref) return "";
  const withoutQuery = ref.split("?")[0];
  return decodeURIComponent(withoutQuery.split("/").pop() ?? withoutQuery);
}
