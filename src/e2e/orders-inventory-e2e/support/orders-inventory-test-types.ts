/*
 * ============================================================
 * ORDERS + INVENTORY E2E TEST TYPES
 * ============================================================
 *
 * Shared types extracted from the original E2E test.
 *
 * Data contracts are preserved.
 * ============================================================
 */

export type OrderStatus =
  | "pending"
  | "shipped"
  | "cancelled";

export type AllocationStatus =
  | "held"
  | "committed"
  | "shipped"
  | "released";

export type Order = {
  id: string;
  number: string;
  status: OrderStatus;
  reason: string | null;
  tracking: string | null;

  items: Array<{
    variant_id: string;
    quantity: number;
  }>;

  allocations: Array<{
    id: string;
    lot_id: string;
    variant_id: string;
    quantity: number;
    state: AllocationStatus;
  }>;
};

export type Lot = {
  id: string;
  variant_id: string;
  batch_code: string;
  expires_on: string;
  on_hand: number;
  held: number;
  committed: number;
  available: number;
  sellable: boolean;
};

export type Movement = {
  id: string;
  lot_id: string;
  delta: number;
  order_id: string | null;
  operation_id: string | null;
};

export type Audit = {
  id: string;
  entity: string;
  entity_id: string;
  action: string;
};

export type Snapshot = {
  ids: {
    product: string;
    variant: string;
    early: string;
    late: string;
  };

  orders: Order[];
  lots: Lot[];
  movements: Movement[];
  audit: Audit[];
};

export type HttpResult = {
  status: number;
  body: unknown;
};

export type ResetResult = {
  ids: Snapshot["ids"];

  orders: Array<{
    id: string;
    number: string;
  }>;
};