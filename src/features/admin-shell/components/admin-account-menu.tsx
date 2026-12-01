"use client";

import { useEffect, useRef, useState } from "react";

import { ChevronDown, UserRound } from "lucide-react";

import { OwnerLogoutButton } from "@/features/auth/components/logout-button";

export function AdminAccountMenu() {
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;

      if (
        target instanceof Node &&
        !containerRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown,
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="admin-account-panel"
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
      >
        <UserRound
          size={20}
          className="text-brand"
          aria-hidden="true"
        />

        <span className="hidden font-medium sm:inline">
          مدیر فروشگاه
        </span>

        <ChevronDown
          size={16}
          className={`text-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />

        <span className="sr-only sm:hidden">
          منوی حساب مدیر
        </span>
      </button>

      {open && (
        <div
          id="admin-account-panel"
          role="group"
          aria-label="حساب مدیر"
          className="absolute left-0 top-full z-50 mt-2 w-64 rounded-2xl border border-border bg-surface p-4 shadow-xl"
        >
          <div className="mb-4 border-b border-border pb-3">
            <p className="text-sm font-semibold text-ink">
              حساب مدیر
            </p>

            <p className="mt-1 text-xs text-muted">
              دسترسی مدیریت فروشگاه
            </p>
          </div>

          <OwnerLogoutButton />
        </div>
      )}
    </div>
  );
}