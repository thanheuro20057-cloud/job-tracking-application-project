"use client";

import Link from "next/link";

/**
 * Shared loading / empty / error presentation.
 *
 * The error state always offers a retry: the most common failure is transient
 * (dev server restarting, network blip, expired session), and the previous UI
 * left users with dead text and no way forward.
 */

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  isRetrying = false,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}) {
  const needsSetup = /not configured|\/setup/i.test(message);
  const needsSignIn = /sign in|session has expired/i.test(message);

  return (
    <div
      role="alert"
      className="rounded-[26px] border border-border bg-status-rejected px-6 py-5"
    >
      <p className="text-sm font-semibold text-status-rejected-foreground">{title}</p>
      <p className="mt-1 text-sm text-status-rejected-foreground/80">{message}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60"
          >
            {isRetrying ? "Retrying…" : "Try again"}
          </button>
        ) : null}
        {needsSetup ? (
          <Link
            href="/setup"
            className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold"
          >
            Open setup guide
          </Link>
        ) : null}
        {needsSignIn ? (
          <Link
            href="/login"
            className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold"
          >
            Sign in again
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  actionHref,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="rounded-[26px] border border-dashed border-border bg-secondary/60 px-6 py-10 text-center">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{message}</p>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-5 inline-block rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="h-16 animate-pulse rounded-2xl border border-border/70 bg-secondary"
        />
      ))}
    </div>
  );
}
