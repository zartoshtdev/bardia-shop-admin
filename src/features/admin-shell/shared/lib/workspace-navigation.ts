/**
 * Session-only memory for approved administrative list locations.
 *
 * Does not store:
 * - API responses
 * - Product or order records
 * - Editing forms
 * - Creation forms
 * - Authentication data
 */

const KEY = "bardia:workspace:navigation:v1";
const MAX_URL = 2048;

const PRODUCT_EDITOR_KEY = "bardia:workspace:product-editor:v1";

const PRODUCT_EDITOR_PATTERN = /^\/products\/[A-Za-z0-9_-]{1,100}\/edit$/;

/**
 * Remember only the last product editor route.
 *
 * No edited values or server records are stored.
 * Revisiting the route mounts the normal editor,
 * which retrieves authoritative server data.
 */
export function rememberWorkspaceProductEditor(pathname: string): void {
  if (typeof window === "undefined" || !PRODUCT_EDITOR_PATTERN.test(pathname)) {
    return;
  }

  try {
    window.sessionStorage.setItem(PRODUCT_EDITOR_KEY, pathname);

    rememberWorkspaceDetail(pathname);
  } catch {
    // Restricted browser storage.
  }
}

export function getWorkspaceProductEditor(sidebarHref: string): string | null {
  if (typeof window === "undefined" || sidebarHref !== "/products") {
    return null;
  }

  try {
    const value = window.sessionStorage.getItem(PRODUCT_EDITOR_KEY);

    return value && PRODUCT_EDITOR_PATTERN.test(value) ? value : null;
  } catch {
    return null;
  }
}

type WorkspaceDetailSection = "products" | "orders" | "blog";

const DETAIL_PREFIX = "bardia:workspace:detail:v1:";

const DETAIL_ROUTES: Readonly<Record<WorkspaceDetailSection, RegExp>> = {
  products: /^\/products\/(?!new(?:\/|$))[A-Za-z0-9_-]{1,100}(?:\/edit)?$/,
  orders: /^\/orders\/[A-Za-z0-9_-]{1,100}$/,
  blog: /^\/blog\/articles\/(?!new(?:\/|$))[A-Za-z0-9_-]{1,100}$/,
};

const DETAIL_ROOTS: Readonly<Record<WorkspaceDetailSection, string>> = {
  products: "/products",
  orders: "/orders",
  blog: "/blog",
};

function detailSection(pathname: string): WorkspaceDetailSection | null {
  for (const section of ["products", "orders", "blog"] as const) {
    if (DETAIL_ROUTES[section].test(pathname)) {
      return section;
    }
  }

  return null;
}

function detailKey(section: WorkspaceDetailSection): string {
  return DETAIL_PREFIX + section;
}

export function rememberWorkspaceDetail(pathname: string): void {
  if (typeof window === "undefined") return;

  const section = detailSection(pathname);

  if (!section) return;

  try {
    sessionStorage.setItem(detailKey(section), pathname);
  } catch {
    // Restricted browser storage.
  }
}

export function getWorkspaceDetail(sidebarHref: string): string | null {
  if (typeof window === "undefined") return null;

  const section = (Object.keys(DETAIL_ROOTS) as WorkspaceDetailSection[]).find(
    (item) => DETAIL_ROOTS[item] === sidebarHref,
  );

  if (!section) return null;

  try {
    const value = sessionStorage.getItem(detailKey(section));

    return value && DETAIL_ROUTES[section].test(value) ? value : null;
  } catch {
    return null;
  }
}

export function clearWorkspaceDetail(sidebarHref: string): void {
  if (typeof window === "undefined") return;

  const section = (Object.keys(DETAIL_ROOTS) as WorkspaceDetailSection[]).find(
    (item) => DETAIL_ROOTS[item] === sidebarHref,
  );

  if (!section) return;

  try {
    sessionStorage.removeItem(detailKey(section));

    if (section === "products") {
      sessionStorage.removeItem(PRODUCT_EDITOR_KEY);
    }
  } catch {
    // Restricted browser storage.
  }
}

/**
 * Clear the detail route only when the user has
 * actually arrived at its list/root page.
 *
 * Moving from a detail page to another section
 * preserves the last detail.
 */
export function syncWorkspaceDetailNavigation(previousPath: string | null, pathname: string): void {
  if (!previousPath) return;

  const previousSection = detailSection(previousPath);

  if (!previousSection) return;

  const listDestination =
    previousSection === "blog"
      ? pathname === "/blog" || pathname === "/blog/articles"
      : pathname === DETAIL_ROOTS[previousSection];

  if (listDestination) {
    clearWorkspaceDetail(DETAIL_ROOTS[previousSection]);
  }
}
/**
 * Last active page in each major workspace section.
 *
 * Creation draft storage is intentionally independent.
 * No product data, article data or credentials are stored.
 */

type ActiveSection = "products" | "orders" | "blog";

const ACTIVE_PREFIX = "bardia:workspace:active-route:v1:";

const ACTIVE_ROOTS: Readonly<Record<ActiveSection, string>> = {
  products: "/products",
  orders: "/orders",
  blog: "/blog",
};

const PRODUCT_ACTIVE_DETAIL = /^\/products\/(?!new(?:\/|$))[A-Za-z0-9_-]{1,100}(?:\/edit)?$/;

const ORDER_ACTIVE_DETAIL = /^\/orders\/[A-Za-z0-9_-]{1,100}$/;

const ARTICLE_ACTIVE_DETAIL = /^\/blog\/articles\/(?!new(?:\/|$))[A-Za-z0-9_-]{1,100}$/;

const BLOG_ACTIVE_PAGES = new Set([
  "/blog",
  "/blog/articles",
  "/blog/authors",
  "/blog/categories",
  "/blog/generation",
]);

function activeSection(path: string): ActiveSection | null {
  if (path === "/products" || path === "/products/new" || PRODUCT_ACTIVE_DETAIL.test(path)) {
    return "products";
  }

  if (path === "/orders" || ORDER_ACTIVE_DETAIL.test(path)) {
    return "orders";
  }

  if (BLOG_ACTIVE_PAGES.has(path) || ARTICLE_ACTIVE_DETAIL.test(path)) {
    return "blog";
  }

  return null;
}

function activeKey(section: ActiveSection): string {
  return ACTIVE_PREFIX + section;
}

function validActive(section: ActiveSection, path: string): boolean {
  if (section === "products") {
    return path === "/products" || path === "/products/new" || PRODUCT_ACTIVE_DETAIL.test(path);
  }

  if (section === "orders") {
    return path === "/orders" || ORDER_ACTIVE_DETAIL.test(path);
  }

  return BLOG_ACTIVE_PAGES.has(path) || ARTICLE_ACTIVE_DETAIL.test(path);
}

/**
 * Product creation is remembered as a route. Its IndexedDB
 * draft remains independent and is not modified here.
 */
export function rememberWorkspaceActiveRoute(pathname: string): void {
  if (typeof window === "undefined") return;

  const section = activeSection(pathname);

  if (!section) return;

  const target = pathname;

  if (!validActive(section, target)) return;

  try {
    sessionStorage.setItem(activeKey(section), target);
  } catch {
    // Browser storage is best-effort.
  }

  const onList =
    (section === "products" && pathname === "/products") ||
    (section === "orders" && pathname === "/orders") ||
    (section === "blog" && BLOG_ACTIVE_PAGES.has(pathname));

  if (onList) {
    clearWorkspaceDetail(ACTIVE_ROOTS[section]);
  }
}

export function getWorkspaceActiveRoute(href: string): string | null {
  if (typeof window === "undefined") return null;

  const section =
    href === "/products"
      ? "products"
      : href === "/orders"
        ? "orders"
        : href === "/blog"
          ? "blog"
          : null;

  if (!section) return null;

  try {
    const value = sessionStorage.getItem(activeKey(section));

    return value && validActive(section, value) ? value : null;
  } catch {
    return null;
  }
}

export function selectWorkspaceSectionRoot(href: string): void {
  if (typeof window === "undefined") return;

  const section =
    href === "/products"
      ? "products"
      : href === "/orders"
        ? "orders"
        : href === "/blog"
          ? "blog"
          : null;

  if (!section) return;

  clearWorkspaceDetail(href);

  try {
    sessionStorage.setItem(activeKey(section), href);
  } catch {
    // Restricted browser storage.
  }
}
const locations: Readonly<Record<string, string>> = {
  "/dashboard": "/dashboard",
  "/products": "/products",
  "/orders": "/orders",
  "/brands": "/brands",
  "/categories": "/categories",
  "/audit": "/audit",
  "/inventory": "/inventory",
  "/inventory/history": "/inventory/history",
  "/inventory/settings": "/inventory/settings",
  "/settings": "/settings",
  "/blog": "/blog",
  "/blog/articles": "/blog",
  "/blog/authors": "/blog",
  "/blog/categories": "/blog",
  "/blog/generation": "/blog",
};

function safeLocation(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_URL || !value.startsWith("/")) {
    return null;
  }

  // Reject protocol-relative URLs, fragments and control characters.
  if (value.startsWith("//") || /[\u0000-\u001f\u007f#]/.test(value)) {
    return null;
  }

  try {
    const url = new URL(value, "https://workspace.invalid");

    if (url.origin !== "https://workspace.invalid" || !locations[url.pathname]) {
      return null;
    }

    return url.pathname + url.search;
  } catch {
    return null;
  }
}

function read(): Record<string, string> {
  try {
    const raw = window.sessionStorage.getItem(KEY);

    if (!raw || raw.length > 20_000) {
      return {};
    }

    const value: unknown = JSON.parse(raw);

    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return {};
    }

    const result: Record<string, string> = {};

    for (const [scope, location] of Object.entries(value)) {
      if (typeof locations[scope] !== "string") {
        continue;
      }

      const clean = safeLocation(location);

      if (clean && locations[new URL(clean, "https://workspace.invalid").pathname] === scope) {
        result[scope] = clean;
      }
    }

    return result;
  } catch {
    return {};
  }
}

/**
 * Remember only approved list pages.
 *
 * Create/edit routes remain outside this feature.
 */
export function rememberWorkspaceLocation(pathname: string, search: string): void {
  const scope = locations[pathname];

  if (!scope || typeof window === "undefined") {
    return;
  }

  const location = safeLocation(pathname + (search ? `?${search.replace(/^\?/, "")}` : ""));

  if (!location) {
    return;
  }

  try {
    const state = read();

    state[scope] = location;

    window.sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Navigation remains functional if storage is unavailable.
  }
}

/**
 * Return the remembered location for an approved
 * sidebar destination.
 */
export function getWorkspaceLocation(sidebarHref: string): string | null {
  if (typeof window === "undefined" || locations[sidebarHref] !== sidebarHref) {
    return null;
  }

  return read()[sidebarHref] ?? null;
}

/**
 * Clear navigation memory at authentication boundaries.
 */
export function clearWorkspaceNavigation(): void {
  try {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(KEY);
      window.sessionStorage.removeItem(PRODUCT_EDITOR_KEY);

      for (const section of ["products", "orders", "blog"] as const) {
        window.sessionStorage.removeItem(detailKey(section));

        window.sessionStorage.removeItem(activeKey(section));
      }
    }
  } catch {
    // Restricted browsers may block access to storage.
  }
}
