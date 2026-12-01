"use client";

import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";

import { usePathname } from "next/navigation";

import { X } from "lucide-react";

import { getAdminPageTitle } from "../shared/config/navigation";

import { AdminHeader } from "./admin-header";
import { AdminSidebar } from "./admin-sidebar";
import { WorkspaceNavigationTracker } from "./workspace-navigation-tracker";

const SIDEBAR_STORAGE_KEY = "admin-sidebar-collapsed";

type AdminShellProps = {
  children: ReactNode;
};

export function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const mobileDialogRef = useRef<HTMLDialogElement>(null);

  const pageTitle = getAdminPageTitle(pathname);

  // Read saved preference only after hydration.
  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1");
    } catch {
      // Storage can be unavailable in restricted browsers.
    }
  }, []);

  function toggleSidebar() {
    const nextValue = !collapsed;

    setCollapsed(nextValue);

    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, nextValue ? "1" : "0");
    } catch {
      // Sidebar remains functional without persistence.
    }
  }

  // Let the browser manage modal focus and Escape behavior.
  useEffect(() => {
    const dialog = mobileDialogRef.current;

    if (!dialog) return;

    if (mobileOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileOpen]);

  // Close mobile navigation when the current route changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Avoid leaving an invisible modal open after resizing.
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");

    function handleViewportChange() {
      if (mediaQuery.matches) {
        setMobileOpen(false);
      }
    }

    mediaQuery.addEventListener("change", handleViewportChange);

    return () => {
      mediaQuery.removeEventListener("change", handleViewportChange);
    };
  }, []);

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <a
        href="#admin-main-content"
        className="sr-only focus:absolute focus:right-4 focus:top-4 focus:z-50 focus:not-sr-only focus:rounded-lg focus:bg-surface focus:px-4 focus:py-3 focus:text-brand"
      >
        رفتن به محتوای اصلی
      </a>

      <Suspense fallback={null}>
        <WorkspaceNavigationTracker />
      </Suspense>
      {/* Desktop sidebar */}
      <aside
        aria-label="منوی اصلی"
        className={`sticky top-0 hidden h-dvh shrink-0 overflow-y-auto border-l border-border bg-surface transition-[width] duration-200 motion-reduce:transition-none lg:block ${
          collapsed ? "w-[72px]" : "w-[280px]"
        }`}
      >
        <AdminSidebar collapsed={collapsed} onToggle={toggleSidebar} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader title={pageTitle} onOpenMobileMenu={() => setMobileOpen(true)} />

        <main
          id="admin-main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>

      {/* Mobile navigation */}
      <dialog
        ref={mobileDialogRef}
        id="admin-mobile-navigation"
        aria-label="منوی اصلی پنل مدیریت"
        onClose={() => setMobileOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setMobileOpen(false);
          }
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(320px,calc(100vw-40px))] max-w-none border-0 bg-surface p-0 text-ink shadow-xl backdrop:bg-black/40 lg:hidden"
      >
        <div className="relative h-full">
          <button
            type="button"
            autoFocus
            onClick={() => setMobileOpen(false)}
            aria-label="بستن منوی اصلی"
            className="absolute left-3 top-4 z-10 flex size-11 items-center justify-center rounded-xl text-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <X size={21} aria-hidden="true" />
          </button>

          <AdminSidebar mobile onNavigate={() => setMobileOpen(false)} />
        </div>
      </dialog>
    </div>
  );
}
