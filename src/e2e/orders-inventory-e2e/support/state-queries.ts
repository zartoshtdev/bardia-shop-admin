import assert from "node:assert/strict";

import type {
  Audit,
  Lot,
  Movement,
  Order,
  Snapshot,
} from "./orders-inventory-test-types";

/*
 * ============================================================
 * STATE QUERY HELPERS
 * ============================================================
 *
 * These functions read the in-memory snapshot.
 *
 * They do not modify state.
 * They do not send API requests.
 *
 * Original assertions and filtering behavior
 * are preserved.
 * ============================================================
 */

/*
 * ============================================================
 * OBJECT ASSERTION
 * ============================================================
 */

export function object(
  value: unknown,
): Record<string, unknown> {
  assert.ok(
    value &&
      typeof value === "object" &&
      !Array.isArray(value),
  );

  return value as Record<string, unknown>;
}

/*
 * ============================================================
 * FIND ORDER BY NUMBER
 * ============================================================
 */

export function orderByNumber(
  state: Snapshot,
  number: string,
): Order {
  const value = state.orders.find(
    (item) => item.number === number,
  );

  assert.ok(
    value,
    `Missing order ${number}`,
  );

  return value;
}

/*
 * ============================================================
 * FIND LOT BY ID
 * ============================================================
 */

export function lotById(
  state: Snapshot,
  id: string,
): Lot {
  const value = state.lots.find(
    (item) => item.id === id,
  );

  assert.ok(
    value,
    `Missing lot ${id}`,
  );

  return value;
}

/*
 * ============================================================
 * FIND ORDER AUDIT EVENTS
 * ============================================================
 */

export function orderAudits(
  state: Snapshot,
  id: string,
  action: string,
): Audit[] {
  return state.audit.filter(
    (item) =>
      item.entity === "order" &&
      item.entity_id === id &&
      item.action === action,
  );
}

/*
 * ============================================================
 * FIND LOT AUDIT EVENTS
 * ============================================================
 */

export function lotAudits(
  state: Snapshot,
  id: string,
  action: string,
): Audit[] {
  return state.audit.filter(
    (item) =>
      item.entity === "lot" &&
      item.entity_id === id &&
      item.action === action,
  );
}

/*
 * ============================================================
 * FIND PHYSICAL MOVEMENTS FOR ORDER
 * ============================================================
 */

export function orderMovements(
  state: Snapshot,
  id: string,
): Movement[] {
  return state.movements.filter(
    (movement) =>
      movement.order_id === id,
  );
}