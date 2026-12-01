import type {
  InventoryLotListItem,
  InventoryLotsFilters,
} from "../schemas/inventory-schema";

import type {
  InventoryLotAction,
} from "../components/inventory-lot-dialog";

/*
 * ==================================================
 * 01. TYPES
 * ==================================================
 */

export type Props = {
  items: InventoryLotListItem[];

  /*
   * Kept for compatibility with InventoryManager.
   *
   * Expiry badges must NOT depend on this filter.
   */
  expiryFilter?:
    InventoryLotsFilters["expiry"];

  disabled: boolean;

  onRefresh: () => void;
};

export type SelectedOperation = {
  lot: InventoryLotListItem;

  mode: InventoryLotAction;
};

export type ExpiryBadgeProps = {
  lot: InventoryLotListItem;

  today: string;

  warningUntil: string | null;

  settingsFailed: boolean;
};
