import type { Brand } from "../../schemas/brand-schema";

export const BRAND_PAGE_SIZE = 10;

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .toLocaleLowerCase("fa-IR")
    .trim();
}

export function searchBrands(
  brands: readonly Brand[],
  query: string,
): readonly Brand[] {
  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) {
    return brands;
  }

  return brands.filter((brand) =>
    normalizeSearchText(brand.name).includes(normalizedQuery),
  );
}

export type BrandPage = Readonly<{
  items: readonly Brand[];
  page: number;
  totalPages: number;
  total: number;
  start: number;
  end: number;
}>;

export function paginateBrands(
  brands: readonly Brand[],
  requestedPage: number,
  pageSize = BRAND_PAGE_SIZE,
): BrandPage {
  const safePageSize =
    Number.isInteger(pageSize) && pageSize > 0
      ? pageSize
      : BRAND_PAGE_SIZE;

  const total = brands.length;

  const totalPages = Math.max(
    1,
    Math.ceil(total / safePageSize),
  );

  const safeRequestedPage = Number.isFinite(requestedPage)
    ? Math.trunc(requestedPage)
    : 1;

  const page = Math.min(
    Math.max(1, safeRequestedPage),
    totalPages,
  );

  const startIndex = (page - 1) * safePageSize;

  const items = brands.slice(
    startIndex,
    startIndex + safePageSize,
  );

  return {
    items,
    page,
    totalPages,
    total,
    start: total === 0 ? 0 : startIndex + 1,
    end: Math.min(startIndex + safePageSize, total),
  };
}