"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";

import {
  Package,
  ChevronsRight,
  ClipboardList,
  Clock3,
  LayoutGrid,
  Settings,
  Warehouse,
} from "lucide-react";

import { adminNavigation } from "../shared/config/navigation";
import {
  getWorkspaceLocation,
  getWorkspaceActiveRoute,
  selectWorkspaceSectionRoot,
} from "../shared/lib/workspace-navigation";

type AdminSidebarProps = {
  collapsed?: boolean;
  mobile?: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
};

const animationEase = "ease-[cubic-bezier(0.22,1,0.36,1)]";

const animationDuration = "duration-[380ms]";

/*
 * Inventory navigation:
 * Preserve the three existing inventory routes.
 */

function InventorySettingsIcon({
  size = 20,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <Warehouse size={size} strokeWidth={1.8} className="shrink-0" />

      <Settings
        size={Math.round(size * 0.55)}
        strokeWidth={2.3}
        className="absolute -bottom-1 -right-1 rounded-full bg-surface"
      />
    </span>
  );
}
function StoreSettingsIcon({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <Package size={size} strokeWidth={1.8} className="shrink-0" />

      <Settings
        size={Math.round(size * 0.55)}
        strokeWidth={2.3}
        className="absolute -bottom-1 -right-1 rounded-full bg-surface"
      />
    </span>
  );
}

function InventoryHistoryIcon({
  size = 20,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <Warehouse size={size} strokeWidth={1.8} className="shrink-0" />

      <Clock3
        size={Math.round(size * 0.55)}
        strokeWidth={2.3}
        className="absolute -bottom-1 -right-1 rounded-full bg-surface"
      />
    </span>
  );
}
const inventoryNavigation = [
  {
    href: "/inventory",
    label: "مدیریت انبار",
    icon: Warehouse,
    available: true,
  },
  {
    href: "/inventory/history",
    label: "گردش و تاریخچه انبار",
    icon: InventoryHistoryIcon,
    available: true,
  },
  {
    href: "/inventory/settings",
    label: "تنظیمات انبار",
    icon: InventorySettingsIcon,
    available: true,
  },
];

/*
 * Orders fallback:
 * Used only when /orders does not already
 * exist in adminNavigation.
 */

const fallbackOrdersNavigation = {
  href: "/orders",
  label: "مدیریت سفارش‌ها",
  icon: ClipboardList,
  available: true,
};

/*
 * Preserve existing navigation entries.
 *
 * - Remove inventory placeholders because
 *   the active inventory routes are added below.
 *
 * - If /orders already exists, activate it.
 *
 * - Preserve its original position and icon.
 */

const inventoryPaths = new Set(inventoryNavigation.map((item) => item.href));

const baseNavigation = adminNavigation
  .filter((item) => !inventoryPaths.has(item.href))
  .map((item) =>
    item.href === "/orders"
      ? {
          ...item,
          available: true,
        }
      : item,
  );

const hasOrdersNavigation = baseNavigation.some((item) => item.href === "/orders");

const sidebarNavigation = [
  ...baseNavigation,

  ...(hasOrdersNavigation ? [] : [fallbackOrdersNavigation]),

  ...inventoryNavigation,
];

export function AdminSidebar({
  collapsed = false,
  mobile = false,
  onToggle,
  onNavigate,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const labelClasses = [
    "flex min-w-0 flex-1 items-center gap-2",
    "overflow-hidden whitespace-nowrap",
    "transition-[max-width,opacity,transform]",
    animationDuration,
    animationEase,
    "motion-reduce:transition-none",
    collapsed ? "max-w-0 translate-x-1 opacity-0" : "max-w-[220px] translate-x-0 opacity-100",
  ].join(" ");

  const menuItemClasses = [
    "flex min-h-11 items-center rounded-xl",
    "px-3 py-2.5 text-sm font-medium",
    "transition-[gap,background-color,color]",
    animationDuration,
    animationEase,
    "motion-reduce:transition-none",
    collapsed ? "gap-0" : "gap-3",
  ].join(" ");

  return (
    <div className="flex h-full min-w-0 flex-col">
      {/* Sidebar header */}

      <div
        className={[
          "flex h-20 min-w-0 items-center border-b border-border px-3",
          "transition-[gap]",
          animationDuration,
          animationEase,
          "motion-reduce:transition-none",
          collapsed ? "gap-0" : "gap-3",
        ].join(" ")}
      >
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"
        >
          <LayoutGrid size={21} />
        </span>

        <span
          aria-hidden={collapsed}
          className={[
            "min-w-0 overflow-hidden whitespace-nowrap",
            "text-base font-bold text-ink",
            "transition-[max-width,opacity,transform]",
            animationDuration,
            animationEase,
            "motion-reduce:transition-none",
            collapsed ? "max-w-0 translate-x-1 opacity-0" : "max-w-48 translate-x-0 opacity-100",
          ].join(" ")}
        >
          پنل مدیریت
        </span>
        {/* Mobile-only store logo */}
        {mobile && (
          <Link
            href="/dashboard"
            onClick={onNavigate}
            aria-label="رفتن به داشبورد"
            className="
              ms-auto flex size-16
              shrink-0 items-center
              justify-center rounded-xl
              focus-visible:outline-2
              focus-visible:outline-brand
            "
          ></Link>
        )}
      </div>

      {/* Navigation */}

      <nav
        aria-label="بخش‌های پنل مدیریت"
        className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-3 py-5"
      >
        {sidebarNavigation.map((item) => {
          const Icon = item.href === "/settings" ? StoreSettingsIcon : item.icon;

          /*
           * Inventory root must not remain active
           * on its history or settings pages.
           *
           * Orders remains active on /orders/[id].
           */

          const isInventoryRoot = item.href === "/inventory";

          const isActive =
            pathname === item.href || (!isInventoryRoot && pathname.startsWith(`${item.href}/`));

          /* Unavailable navigation item */

          if (!item.available) {
            return (
              <div
                key={item.href}
                aria-disabled="true"
                title={`${item.label} - به‌زودی`}
                className={[menuItemClasses, "cursor-not-allowed text-muted/70"].join(" ")}
              >
                <Icon size={20} className="shrink-0" aria-hidden="true" />

                {collapsed && (
                  <span className="sr-only">
                    {item.label}
                    {" - "}
                    به‌زودی
                  </span>
                )}

                <span aria-hidden={collapsed} className={labelClasses}>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>

                  <span className="shrink-0 rounded-md bg-canvas px-2 py-1 text-[10px]">
                    به‌زودی
                  </span>
                </span>
              </div>
            );
          }

          /* Available navigation item */

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(event) => {
                // Preserve modified-click and new-tab behavior.
                if (
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                ) {
                  onNavigate?.();
                  return;
                }

                const sectionRoot = item.href;

                const managed =
                  sectionRoot === "/products" ||
                  sectionRoot === "/orders" ||
                  sectionRoot === "/blog";

                const insideSection =
                  pathname === sectionRoot || pathname.startsWith(`${sectionRoot}/`);

                if (managed && insideSection) {
                  selectWorkspaceSectionRoot(sectionRoot);
                }

                // Draft restoration is explicitly initiated
                // from the create form, not from the sidebar.
                // Keep the active detail/editor route when one
                // exists. For list roots, prefer the already
                // remembered URL including filters and pagination.
                const activeRoute = managed ? getWorkspaceActiveRoute(sectionRoot) : null;

                const remembered = managed
                  ? insideSection
                    ? null
                    : activeRoute && activeRoute !== sectionRoot
                      ? activeRoute
                      : (getWorkspaceLocation(sectionRoot) ?? activeRoute)
                  : getWorkspaceLocation(sectionRoot);

                if (remembered && remembered !== item.href) {
                  event.preventDefault();
                  router.push(remembered);
                }

                onNavigate?.();
              }}
              aria-current={isActive ? "page" : undefined}
              aria-label={collapsed ? item.label : undefined}
              title={collapsed ? item.label : undefined}
              className={[
                menuItemClasses,
                "focus-visible:outline-2",
                "focus-visible:outline-offset-2",
                "focus-visible:outline-brand",
                isActive ? "bg-brand/10 text-brand" : "text-muted hover:bg-canvas hover:text-ink",
              ].join(" ")}
            >
              <Icon size={20} className="shrink-0" aria-hidden="true" />

              <span aria-hidden={collapsed} className={labelClasses}>
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop collapse / expand */}

      {!mobile && (
        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={onToggle}
            title={collapsed ? "باز کردن سایدبار" : "جمع کردن سایدبار"}
            aria-label={collapsed ? "باز کردن سایدبار" : "جمع کردن سایدبار"}
            aria-expanded={!collapsed}
            className={[
              "flex min-h-11 w-full items-center rounded-xl px-3",
              "text-sm text-muted",
              "transition-[gap,background-color,color]",
              animationDuration,
              animationEase,
              "hover:bg-canvas hover:text-ink",
              "focus-visible:outline-2",
              "focus-visible:outline-brand",
              "motion-reduce:transition-none",
              collapsed ? "gap-0" : "gap-3",
            ].join(" ")}
          >
            <ChevronsRight
              size={20}
              aria-hidden="true"
              className={[
                "shrink-0",
                "transition-transform",
                animationDuration,
                animationEase,
                "motion-reduce:transition-none",
                collapsed ? "rotate-180" : "rotate-0",
              ].join(" ")}
            />

            <span
              aria-hidden={collapsed}
              className={[
                "min-w-0 overflow-hidden whitespace-nowrap",
                "text-right",
                "transition-[max-width,opacity,transform]",
                animationDuration,
                animationEase,
                "motion-reduce:transition-none",
                collapsed
                  ? "max-w-0 translate-x-1 opacity-0"
                  : "max-w-40 translate-x-0 opacity-100",
              ].join(" ")}
            >
              جمع کردن منو
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
