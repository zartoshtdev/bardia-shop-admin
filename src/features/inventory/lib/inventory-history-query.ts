import {
  inventoryHistoryFiltersSchema,
} from "../schemas/inventory-history-schema";

import type {
  ParsedQuery,
} from "../types/inventory-history-types";

const ALLOWED_PARAMS = new Set([
  "tab",
  "lot_id",
  "page",
  "limit",
  "sort",
]);

/*
 * ==================================================
 * 05. READ HISTORY URL
 * ==================================================
 *
 * Examples:
 *
 * /inventory/history
 *
 * /inventory/history?tab=audit
 *
 * /inventory/history?lot_id=UUID
 *
 * Only documented filters are accepted.
 */

export function parseHistoryQuery(
  queryString: string,
): ParsedQuery {
  const params =
    new URLSearchParams(
      queryString,
    );

  for (const key of params.keys()) {
    if (
      !ALLOWED_PARAMS.has(key) ||
      params.getAll(key).length !== 1
    ) {
      return {
        tab: "movements",

        filters: null,

        error:
          "پارامترهای آدرس تاریخچه معتبر نیستند.",
      };
    }
  }

  const rawTab =
    params.get("tab") ??
    "movements";

  if (
    rawTab !== "movements" &&
    rawTab !== "audit"
  ) {
    return {
      tab: "movements",

      filters: null,

      error:
        "بخش تاریخچه انتخاب‌شده معتبر نیست.",
    };
  }

  const rawPage =
    params.get("page") ??
    "1";

  if (
    !/^[1-9][0-9]{0,5}$/.test(rawPage) ||
    Number(rawPage) > 100_000
  ) {
    return {
      tab: rawTab,

      filters: null,

      error:
        "شماره صفحه تاریخچه معتبر نیست.",
    };
  }

  const parsed =
    inventoryHistoryFiltersSchema.safeParse({
      lot_id:
        params.get("lot_id") ??
        undefined,

      page:
        Number(rawPage),

      limit:
        Number(
          params.get("limit") ??
          "20",
        ),

      sort:
        params.get("sort") ??
        "newest",
    });

  if (!parsed.success) {
    return {
      tab: rawTab,

      filters: null,

      error:
        "شناسه سری یا مقادیر فیلترهای تاریخچه معتبر نیستند.",
    };
  }

  return {
    tab: rawTab,

    filters: parsed.data,

    error: null,
  };
}
