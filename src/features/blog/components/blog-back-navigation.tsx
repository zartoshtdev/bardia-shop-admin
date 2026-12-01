"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";

export function BlogBackNavigation() {
  const pathname = usePathname();
  const parts = pathname?.split("/").filter(Boolean) ?? [];

  if (parts[0] !== "blog" || parts.length < 2) {
    return null;
  }

  // Article editing already has its own two-button navigation.
  if (/^\/blog\/articles\/[^/]+$/.test(pathname ?? "")) {
    return null;
  }

  const parent = `/${parts.slice(0, -1).join("/")}`;

  const label = parts.length === 2 ? "بازگشت به مدیریت وبلاگ" : "بازگشت به صفحه قبل";

  return (
    <nav dir="rtl" aria-label="ناوبری بازگشت وبلاگ" className="mb-5">
      <Link
        href={parent}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
      >
        <ArrowRight size={18} aria-hidden="true" />
        <span>{label}</span>
      </Link>
    </nav>
  );
}
