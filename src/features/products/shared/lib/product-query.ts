import type {
  ProductStatus,
} from "../../schemas/product-schema";

export type ProductPageLimit =
  | 10
  | 20
  | 50
  | 100;

export type ProductSort =
  | "newest"
  | "oldest";

export type ProductStockFilter =
  | ""
  | "available"
  | "out"
  | "low";

export type ProductDiscountFilter =
  | ""
  | "true"
  | "false";

export type ProductExpiryFilter =
  | ""
  | "near"
  | "expired";

export type ProductListFilters = {
  page: number;

  limit: ProductPageLimit;

  sort: ProductSort;

  q: string;

  category_id: string;

  brand_id: string;

  status: ProductStatus | "";

  min_price: string;

  max_price: string;

  stock: ProductStockFilter;

  discount: ProductDiscountFilter;

  expiry: ProductExpiryFilter;

  created_from: string;

  created_to: string;
};

export const DEFAULT_PRODUCT_FILTERS: ProductListFilters = {
  page: 1,

  limit: 20,

  sort: "newest",

  q: "",

  category_id: "",

  brand_id: "",

  status: "",

  min_price: "",

  max_price: "",

  stock: "",

  discount: "",

  expiry: "",

  created_from: "",

  created_to: "",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MONEY_PATTERN =
  /^(0|[1-9][0-9]{0,11})$/;

const PAGE_LIMITS: readonly ProductPageLimit[] = [
  10,
  20,
  50,
  100,
];

const PRODUCT_STATUSES: readonly ProductStatus[] = [
  "draft",
  "published",
  "archived",
];

const STOCK_FILTERS: readonly Exclude<
  ProductStockFilter,
  ""
>[] = [
  "available",
  "out",
  "low",
];

const DISCOUNT_FILTERS: readonly Exclude<
  ProductDiscountFilter,
  ""
>[] = [
  "true",
  "false",
];

const EXPIRY_FILTERS: readonly Exclude<
  ProductExpiryFilter,
  ""
>[] = [
  "near",
  "expired",
];

type SearchParamsReader = {
  get(name: string): string | null;
};

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function isMoney(value: string): boolean {
  return MONEY_PATTERN.test(value);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const timestamp = Date.parse(
    `${value}T00:00:00Z`,
  );

  if (!Number.isFinite(timestamp)) {
    return false;
  }

  return (
    new Date(timestamp)
      .toISOString()
      .slice(0, 10) === value
  );
}

function readPage(value: string | null): number {
  if (value === null || !/^[0-9]+$/.test(value)) {
    return 1;
  }

  const parsed = Number(value);

  if (
    !Number.isSafeInteger(parsed) ||
    parsed < 1 ||
    parsed > 100000
  ) {
    return 1;
  }

  return parsed;
}

function readLimit(
  value: string | null,
): ProductPageLimit {
  const parsed = Number(value);

  if (
    PAGE_LIMITS.includes(
      parsed as ProductPageLimit,
    )
  ) {
    return parsed as ProductPageLimit;
  }

  return 20;
}

function readSort(
  value: string | null,
): ProductSort {
  return value === "oldest"
    ? "oldest"
    : "newest";
}

function readEnum<T extends string>(
  value: string | null,
  allowed: readonly T[],
): T | "" {
  if (
    value !== null &&
    allowed.includes(value as T)
  ) {
    return value as T;
  }

  return "";
}

function readUuid(
  value: string | null,
): string {
  if (value === null) {
    return "";
  }

  const trimmed = value.trim();

  return isUuid(trimmed)
    ? trimmed
    : "";
}

function readBrandIds(
  value: string | null,
): string {
  if (!value) {
    return "";
  }

  const ids = value
    .split(",")
    .map((item) => item.trim());

  if (
    ids.length === 0 ||
    ids.some((id) => !isUuid(id))
  ) {
    return "";
  }

  return Array.from(
    new Set(ids),
  ).join(",");
}

function readMoney(
  value: string | null,
): string {
  if (
    value === null ||
    !isMoney(value)
  ) {
    return "";
  }

  return value;
}

function readDate(
  value: string | null,
): string {
  if (
    value === null ||
    !isValidDate(value)
  ) {
    return "";
  }

  return value;
}

/*
 * Read URL filters safely.
 *
 * Invalid values are replaced by defaults.
 * This function does not call any API.
 */

export function readProductListFilters(
  params: SearchParamsReader,
): ProductListFilters {
  return {
    page: readPage(
      params.get("page"),
    ),

    limit: readLimit(
      params.get("limit"),
    ),

    sort: readSort(
      params.get("sort"),
    ),

    q: (
      params.get("q") ?? ""
    )
      .trim()
      .slice(0, 200),

    category_id: readUuid(
      params.get("category_id"),
    ),

    brand_id: readBrandIds(
      params.get("brand_id"),
    ),

    status: readEnum(
      params.get("status"),
      PRODUCT_STATUSES,
    ),

    min_price: readMoney(
      params.get("min_price"),
    ),

    max_price: readMoney(
      params.get("max_price"),
    ),

    stock: readEnum(
      params.get("stock"),
      STOCK_FILTERS,
    ),

    discount: readEnum(
      params.get("discount"),
      DISCOUNT_FILTERS,
    ),

    expiry: readEnum(
      params.get("expiry"),
      EXPIRY_FILTERS,
    ),

    created_from: readDate(
      params.get("created_from"),
    ),

    created_to: readDate(
      params.get("created_to"),
    ),
  };
}

/*
 * Check invalid ranges before requesting.
 */

export function getProductFilterError(
  filters: ProductListFilters,
): string | null {
  if (
    filters.min_price &&
    filters.max_price &&
    BigInt(filters.min_price) >
      BigInt(filters.max_price)
  ) {
    return "حداقل قیمت نمی‌تواند از حداکثر قیمت بیشتر باشد.";
  }

  if (
    filters.created_from &&
    filters.created_to &&
    filters.created_from >
      filters.created_to
  ) {
    return "تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد.";
  }

  return null;
}

/*
 * Convert filters into supported API parameters.
 *
 * Empty filters are omitted.
 * All values are encoded with URLSearchParams.
 */

export function buildProductQueryParams(
  filters: ProductListFilters,
): URLSearchParams {
  const params = new URLSearchParams();

  params.set(
    "page",
    String(filters.page),
  );

  params.set(
    "limit",
    String(filters.limit),
  );

  params.set(
    "sort",
    filters.sort,
  );

  const query = filters.q
    .trim()
    .slice(0, 200);

  if (query) {
    params.set("q", query);
  }

  if (
    filters.category_id &&
    isUuid(filters.category_id)
  ) {
    params.set(
      "category_id",
      filters.category_id,
    );
  }

  const brandIds = readBrandIds(
    filters.brand_id,
  );

  if (brandIds) {
    params.set(
      "brand_id",
      brandIds,
    );
  }

  if (filters.status) {
    params.set(
      "status",
      filters.status,
    );
  }

  if (
    filters.min_price &&
    isMoney(filters.min_price)
  ) {
    params.set(
      "min_price",
      filters.min_price,
    );
  }

  if (
    filters.max_price &&
    isMoney(filters.max_price)
  ) {
    params.set(
      "max_price",
      filters.max_price,
    );
  }

  if (filters.stock) {
    params.set(
      "stock",
      filters.stock,
    );
  }

  if (filters.discount) {
    params.set(
      "discount",
      filters.discount,
    );
  }

  if (filters.expiry) {
    params.set(
      "expiry",
      filters.expiry,
    );
  }

  if (
    filters.created_from &&
    isValidDate(filters.created_from)
  ) {
    params.set(
      "created_from",
      filters.created_from,
    );
  }

  if (
    filters.created_to &&
    isValidDate(filters.created_to)
  ) {
    params.set(
      "created_to",
      filters.created_to,
    );
  }

  return params;
}

/*
 * URL for the product management page.
 *
 * Useful when linking from categories
 * or brands to a filtered product list.
 */

export function buildProductsPageUrl(
  filters: ProductListFilters,
): string {
  const params = buildProductQueryParams(
    filters,
  );

  return `/products?${params.toString()}`;
}

/*
 * URL for the same-origin API.
 *
 * Browser must never request NestJS directly
 * with an admin token.
 */

export function buildProductsApiUrl(
  filters: ProductListFilters,
): string {
  const params = buildProductQueryParams(
    filters,
  );

  return `/api/admin/products?${params.toString()}`;
}