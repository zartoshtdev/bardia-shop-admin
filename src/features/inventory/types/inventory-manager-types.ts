import type {
  ProductDetail,
} from "@/features/products/schemas/product-schema";

import type {
  InventoryLotsFilters,
  InventoryLotsResponse,
} from "../schemas/inventory-schema";

/*
 * ==================================================
 * 02. TYPES
 * ==================================================
 */

export type ParsedInventoryQuery =
  | {
      filters: InventoryLotsFilters;

      productId: string | null;

      error: null;
    }
  | {
      filters: null;

      productId: null;

      error: string;
    };

export type InventoryLoadState = {

  key: string;

  data: InventoryLotsResponse | null;

  product: ProductDetail | null;

  loading: boolean;

  error: string | null;

  loadedAt: number | null;
};
