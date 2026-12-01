import { getInventoryLots } from "./inventory-api";

import type {
  InventoryLotListItem,
  InventoryLotsFilters,
  InventoryLotsResponse,
} from "../schemas/inventory-schema";

import type {
  ProductDetail,
} from "@/features/products/schemas/product-schema";

/*
 * ==================================================
 * 01. CONSTANTS
 * ==================================================
 */

const MAX_CONCURRENT_VARIANTS = 3;

const FETCH_PAGE_SIZE = 100;

/*
 * ==================================================
 * 02. GET ALL LOTS OF A PRODUCT
 * ==================================================
 *
 * The backend accepts one variant_id per request.
 *
 * A product may contain multiple variants,
 * including inactive variants.
 *
 * This function:
 *
 * 1. Collects all product variant IDs.
 * 2. Fetches every inventory page per variant.
 * 3. Combines the results.
 * 4. Removes duplicate lot IDs.
 * 5. Sorts the complete result.
 * 6. Applies client-side pagination.
 *
 * Incomplete results must not be displayed
 * when any request fails.
 */

export async function getProductInventoryLots(
  product: ProductDetail,
  filters: InventoryLotsFilters,
  signal?: AbortSignal,
): Promise<InventoryLotsResponse> {

  /*
   * ================================================
   * 03. COLLECT VARIANT IDS
   * ================================================
   */

  const variantIds = Array.from(
    new Set(
      product.variants.map(
        (variant) => variant.id,
      ),
    ),
  );

  const allItems: InventoryLotListItem[] = [];

  /*
   * ================================================
   * 04. REQUEST CANCELLATION
   * ================================================
   */

  const controller = new AbortController();

  const abortWorkers = () => {
    controller.abort();
  };

  signal?.addEventListener(
    "abort",
    abortWorkers,
    { once: true },
  );

  if (signal?.aborted) {
    controller.abort();
  }

  let nextVariantIndex = 0;

  /*
   * ================================================
   * 05. FETCH VARIANT INVENTORY
   * ================================================
   */

  async function worker(): Promise<void> {

    while (
      nextVariantIndex < variantIds.length
    ) {

      if (controller.signal.aborted) {
        throw new DOMException(
          "Request aborted",
          "AbortError",
        );
      }

      const variantId =
        variantIds[nextVariantIndex++];

      let page = 1;

      let pages = 1;

      /*
       * Fetch every page.
       *
       * Do not assume the first page contains
       * all inventory lots.
       */

      do {

        const response =
          await getInventoryLots(
            {
              variant_id: variantId,

              expiry: filters.expiry,

              sort:
                filters.sort ?? "newest",

              page,

              limit: FETCH_PAGE_SIZE,
            },
            controller.signal,
          );

        allItems.push(
          ...response.items,
        );

        pages = response.pages;

        page += 1;

      } while (page <= pages);
    }
  }

  /*
   * ================================================
   * 06. RUN LIMITED CONCURRENT REQUESTS
   * ================================================
   */

  try {

    await Promise.all(
      Array.from(
        {
          length: Math.min(
            MAX_CONCURRENT_VARIANTS,
            variantIds.length,
          ),
        },
        () => worker(),
      ),
    );

  } catch (error) {

    controller.abort();

    throw error;

  } finally {

    signal?.removeEventListener(
      "abort",
      abortWorkers,
    );
  }

  if (controller.signal.aborted) {
    throw new DOMException(
      "Request aborted",
      "AbortError",
    );
  }

  /*
   * ================================================
   * 07. REMOVE DUPLICATES
   * ================================================
   *
   * Deduplicate using lot.id.
   *
   * Never deduplicate using batch_code.
   */

  const uniqueItems = Array.from(
    new Map(
      allItems.map(
        (lot) => [
          lot.id,
          lot,
        ],
      ),
    ).values(),
  );

  /*
   * ================================================
   * 08. SORT ALL LOTS
   * ================================================
   */

  const newest =
    (filters.sort ?? "newest") ===
    "newest";

  uniqueItems.sort(
    (a, b) => {

      const dateDifference =
        Date.parse(a.created_at) -
        Date.parse(b.created_at);

      if (dateDifference !== 0) {

        return newest
          ? -dateDifference
          : dateDifference;
      }

      return newest
        ? b.id.localeCompare(a.id)
        : a.id.localeCompare(b.id);
    },
  );

  /*
   * ================================================
   * 09. APPLY PAGINATION
   * ================================================
   */

  const page =
    filters.page ?? 1;

  const limit =
    filters.limit ?? 20;

  const total =
    uniqueItems.length;

  const startIndex =
    (page - 1) * limit;

  const endIndex =
    page * limit;

  /*
   * ================================================
   * 10. RETURN PAGINATED RESPONSE
   * ================================================
   */

  return {
    items: uniqueItems.slice(
      startIndex,
      endIndex,
    ),

    total,

    page,

    limit,

    pages: Math.ceil(
      total / limit,
    ),
  };
}