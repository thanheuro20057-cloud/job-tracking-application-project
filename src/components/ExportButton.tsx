/**
 * Downloads the user's applications as CSV.
 *
 * Uses a plain anchor rather than next/link on purpose: this URL is a file
 * download, not a page. A client-side navigation would try to render the CSV as
 * a route and the download would never start.
 */
export default function ExportButton({ className = "" }: { className?: string }) {
  return (
    <a
      href="/api/applications/export"
      download
      className={`rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold transition hover:bg-secondary ${className}`}
    >
      Export CSV
    </a>
  );
}
