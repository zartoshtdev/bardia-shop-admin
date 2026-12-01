import type {
  InventoryMovementsResponse,
} from "../schemas/inventory-schema";

import type {
  InventoryAuditResponse,
  InventoryHistoryFilters,
  InventoryHistoryTab,
} from "../schemas/inventory-history-schema";

/*
 * ==================================================
 * 02. TYPES
 * ==================================================
 */

export type ParsedQuery =
  | {
      tab: InventoryHistoryTab;

      filters: InventoryHistoryFilters;

      error: null;
    }
  | {
      tab: InventoryHistoryTab;

      filters: null;

      error: string;
    };

export type HistoryData =
  | {
      tab: "movements";

      response: InventoryMovementsResponse;
    }
  | {
      tab: "audit";

      response: InventoryAuditResponse;
    };

export type LoadState = {
  key: string;

  loading: boolean;

  data: HistoryData | null;

  error: string | null;

  loadedAt: number | null;
};
