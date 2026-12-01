import type { LucideIcon } from "lucide-react";

import {
  BookOpen,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Tags,
} from "lucide-react";

/*
 * ==================================================
 * 01. NAVIGATION TYPES
 * ==================================================
 */

export type AdminNavigationItem = Readonly<{
  href: `/${string}`;
  label: string;
  description: string;
  icon: LucideIcon;
  available: boolean;
}>;

export type AdminNavigationGroup = Readonly<{
  id: string;
  label: string;
  items: readonly AdminNavigationItem[];
}>;

export type AdminNavigationMatch = Readonly<{
  group: AdminNavigationGroup;
  item: AdminNavigationItem;
}>;

/*
 * ==================================================
 * 02. ADMIN NAVIGATION GROUPS
 * ==================================================
 *
 * Only functional navigation entries are listed.
 *
 * Inventory routes are already managed by the
 * existing AdminSidebar component.
 *
 * To avoid duplicate sidebar links, inventory
 * routes are not added to these groups.
 */

export const adminNavigationGroups: readonly AdminNavigationGroup[] = [
  /*
   * ----------------------------------------------
   * 02.1. DASHBOARD
   * ----------------------------------------------
   */

  {
    id: "overview",
    label: "نمای کلی",
    items: [
      {
        href: "/dashboard",
        label: "داشبورد",
        description: "نمای کلی وضعیت فروشگاه",
        icon: LayoutDashboard,
        available: true,
      },
    ],
  },

  /*
   * ----------------------------------------------
   * 02.2. CATALOG
   * ----------------------------------------------
   */

  {
    id: "catalog",
    label: "مدیریت کاتالوگ",
    items: [
      {
        href: "/products",
        label: "محصولات",
        description: "مدیریت محصولات، قیمت‌ها، تخفیف‌ها و تنوع‌ها",
        icon: Package,
        available: true,
      },
      {
        href: "/brands",
        label: "برندها",
        description: "ایجاد، ویرایش و مدیریت برندهای فروشگاه",
        icon: Tags,
        available: true,
      },
      {
        href: "/categories",
        label: "دسته‌بندی‌ها",
        description: "مدیریت ساختار درختی دسته‌بندی‌ها",
        icon: FolderTree,
        available: true,
      },
    ],
  },

  /*
   * ----------------------------------------------
   * 02.3. ORDERS
   * ----------------------------------------------
   */

  {
    id: "sales",
    label: "فروش",
    items: [
      {
        href: "/orders",
        label: "سفارش‌ها",
        description: "بررسی و مدیریت سفارش‌های مشتریان",
        icon: ShoppingCart,
        available: true,
      },
    ],
  },

  /*
   * ----------------------------------------------
   * 02.4. AUDIT HISTORY
   * ----------------------------------------------
   */

  {
    id: "monitoring",
    label: "نظارت",
    items: [
      {
        href: "/audit",
        label: "تاریخچه فعالیت‌ها",
        description: "مشاهده رویدادهای ثبت‌شده سیستم و تغییرات مدیریتی",
        icon: ClipboardList,
        available: true,
      },
    ],
  },

  /*
   * ----------------------------------------------
   * 02.5. STORE SETTINGS
   * ----------------------------------------------
   */

  {
    id: "content",
    label: "مدیریت محتوا",
    items: [
      {
        href: "/blog",
        label: "مدیریت وبلاگ",
        description: "مدیریت محتوا",
        icon: BookOpen,
        available: true,
      },
    ],
  },

  {
    id: "system",
    label: "سیستم",
    items: [
      {
        href: "/settings",
        label: "تنظیمات فروشگاه",
        description: "مدیریت نام و شماره تماس فروشگاه",
        icon: Settings,
        available: true,
      },
    ],
  },
];

/*
 * ==================================================
 * 03. FLAT NAVIGATION
 * ==================================================
 *
 * Kept for compatibility with existing
 * components that use adminNavigation.
 */

export const adminNavigation: readonly AdminNavigationItem[] = adminNavigationGroups.flatMap(
  (group) => group.items,
);

/*
 * ==================================================
 * 04. FIND MATCHING NAVIGATION ENTRY
 * ==================================================
 *
 * Supports exact routes and nested routes.
 *
 * The longest matching route wins.
 *
 * Existing behavior is preserved.
 */

export function getAdminNavigationMatch(pathname: string): AdminNavigationMatch | null {
  let match: AdminNavigationMatch | null = null;

  for (const group of adminNavigationGroups) {
    for (const item of group.items) {
      const isMatch = pathname === item.href || pathname.startsWith(`${item.href}/`);

      if (!isMatch) {
        continue;
      }

      if (match === null || item.href.length > match.item.href.length) {
        match = {
          group,
          item,
        };
      }
    }
  }

  return match;
}

/*
 * ==================================================
 * 05. INVENTORY PAGE TITLES
 * ==================================================
 *
 * These routes already exist in the project:
 *
 * /inventory
 * /inventory/history
 * /inventory/settings
 *
 * We only register their display titles.
 *
 * No sidebar entries are added.
 *
 * More specific routes are listed first,
 * so inventory/history and inventory/settings
 * do not accidentally receive the generic
 * "مدیریت انبار" title.
 */

const inventoryPageTitles = [
  {
    href: "/inventory/history",
    title: "گردش و تاریخچه انبار",
  },
  {
    href: "/inventory/settings",
    title: "تنظیمات انبار",
  },
  {
    href: "/inventory",
    title: "مدیریت انبار",
  },
] as const;

/*
 * ==================================================
 * 06. GET PAGE TITLE
 * ==================================================
 *
 * Step 1:
 * Check known inventory routes.
 *
 * Step 2:
 * Use the existing navigation matching system.
 *
 * Step 3:
 * Preserve the existing fallback for unknown routes.
 */

export function getAdminPageTitle(pathname: string): string {
  /*
   * Remove trailing slashes to avoid
   * mismatches between equivalent URLs.
   */

  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";

  /*
   * Match inventory routes first.
   */

  for (const route of inventoryPageTitles) {
    const isMatch =
      normalizedPathname === route.href || normalizedPathname.startsWith(`${route.href}/`);

    if (isMatch) {
      return route.title;
    }
  }

  /*
   * Preserve the existing title resolution
   * for all other management pages.
   */

  return getAdminNavigationMatch(normalizedPathname)?.item.label ?? "پنل مدیریت";
}
