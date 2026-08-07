"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { label: string; href: string };

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Applications", href: "/applications" },
  { label: "Analytics", href: "/analytics" },
  { label: "Settings", href: "/settings" },
];

/**
 * Navigation with an active state. The sidebar previously gave no indication of
 * which page you were on.
 */
export default function NavLinks({
  items = NAV_ITEMS,
  variant = "sidebar",
}: {
  items?: NavItem[];
  variant?: "sidebar" | "bar";
}) {
  const pathname = usePathname() ?? "";

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  if (variant === "bar") {
    return (
      <>
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={
              isActive(item.href)
                ? "text-foreground"
                : "text-muted-foreground transition hover:text-foreground"
            }
          >
            {item.label}
          </Link>
        ))}
      </>
    );
  }

  return (
    <nav aria-label="Sections" className="space-y-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive(item.href) ? "page" : undefined}
          className={`flex items-center rounded-2xl px-3 py-2 text-sm font-medium transition ${
            isActive(item.href)
              ? "bg-primary text-primary-foreground"
              : "hover:bg-secondary"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
