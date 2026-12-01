import { z } from "zod";

import {
  inventoryLotsFiltersSchema,
} from "../schemas/inventory-schema";

import type {
  ParsedInventoryQuery,
} from "../types/inventory-manager-types";

const ALLOWED_QUERY_KEYS = new Set([
  "variant_id",
  "product_id",
  "page",
  "limit",
  "sort",
  "expiry",
]);

const ALLOWED_LIMITS = new Set([
  "10",
  "20",
  "50",
  "100",
]);

/*
 * ==================================================
 * 04. PARSE INVENTORY QUERY
 * ==================================================
 *
 * product_id is a frontend-only URL filter.
 *
 * It must NEVER be sent to the inventory
 * backend API.
 */

export function parseInventoryQuery(
  queryString: string,
): ParsedInventoryQuery {

  const params =
    new URLSearchParams(queryString);

  /*
   * ================================================
   * 04.1. VALIDATE PARAMETER NAMES
   * ================================================
   */

  for (const key of params.keys()) {

    if (
      !ALLOWED_QUERY_KEYS.has(key) ||
      params.getAll(key).length !== 1
    ) {

      return {
        filters: null,

        productId: null,

        error:
          "پارامترهای آدرس انبار معتبر نیستند.",
      };
    }
  }

  /*
   * ================================================
   * 04.2. VALIDATE PAGE
   * ================================================
   */

  const rawPage =
    params.get("page") ?? "1";

  if (
    !/^[1-9][0-9]{0,5}$/.test(rawPage) ||
    Number(rawPage) > 100_000
  ) {

    return {
      filters: null,

      productId: null,

      error:
        "شماره صفحه انبار معتبر نیست.",
    };
  }

  /*
   * ================================================
   * 04.3. VALIDATE LIMIT
   * ================================================
   */

  const rawLimit =
    params.get("limit") ?? "20";

  if (!ALLOWED_LIMITS.has(rawLimit)) {

    return {
      filters: null,

      productId: null,

      error:
        "تعداد ردیف‌های صفحه معتبر نیست.",
    };
  }

  /*
   * ================================================
   * 04.4. VALIDATE PRODUCT ID
   * ================================================
   */

  const productId =
    params.get("product_id");

  if (
    productId &&
    !z.uuid().safeParse(productId).success
  ) {

    return {
      filters: null,

      productId: null,

      error:
        "شناسه محصول معتبر نیست.",
    };
  }

  /*
   * A product filter and a variant filter
   * cannot be active at the same time.
   */

  if (
    productId &&
    params.has("variant_id")
  ) {

    return {
      filters: null,

      productId: null,

      error:
        "فیلتر محصول و تنوع نباید هم‌زمان انتخاب شوند.",
    };
  }

  /*
   * ================================================
   * 04.5. VALIDATE BACKEND FILTERS
   * ================================================
   */

  const parsed =
    inventoryLotsFiltersSchema.safeParse({

      variant_id:
        params.get("variant_id") ??
        undefined,

      page: Number(rawPage),

      limit: Number(rawLimit),

      sort:
        params.get("sort") ??
        "newest",

      expiry:
        params.get("expiry") ??
        undefined,
    });

  if (!parsed.success) {

    return {
      filters: null,

      productId: null,

      error:
        "شناسه تنوع یا مقادیر فیلترهای انبار معتبر نیستند.",
    };
  }

  return {
    filters: parsed.data,

    productId,

    error: null,
  };
}
