import type { ApplicationStatus } from "@/lib/applications";

/**
 * Single source of truth for status colours. These were duplicated as raw hex
 * maps in four components, which is how the new "Saved" and "Withdrawn"
 * statuses would have silently rendered unstyled.
 */
export const STATUS_CLASSES: Record<ApplicationStatus, string> = {
  Saved: "bg-status-saved text-status-saved-foreground",
  Applied: "bg-secondary text-foreground",
  Interview: "bg-status-interview text-status-interview-foreground",
  Offer: "bg-status-offer text-status-offer-foreground",
  Rejected: "bg-status-rejected text-status-rejected-foreground",
  Withdrawn: "bg-muted text-muted-foreground",
};

export function statusClass(status: string): string {
  return (
    STATUS_CLASSES[status as ApplicationStatus] ?? "bg-secondary text-foreground"
  );
}

export default function StatusBadge({
  status,
  className = "",
}: {
  status: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium ${statusClass(status)} ${className}`}
    >
      {status}
    </span>
  );
}
