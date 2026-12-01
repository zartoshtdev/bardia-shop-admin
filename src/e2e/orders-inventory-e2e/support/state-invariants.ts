import assert from "node:assert/strict";

import type {
  Snapshot,
} from "./orders-inventory-test-types";

import {
  orderAudits,
  orderMovements,
} from "./state-queries";

/*
 * ============================================================
 * TEHRAN CURRENT DATE
 * ============================================================
 *
 * Used by inventory availability assertions.
 *
 * The original timezone and formatting
 * behavior are preserved.
 * ============================================================
 */

function tehranToday(): string {
  const parts = new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    },
  ).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(
      (part) => [
        part.type,
        part.value,
      ],
    ),
  );

  return [
    values.year,
    values.month,
    values.day,
  ].join("-");
}

/*
 * ============================================================
 * GLOBAL BEHAVIORAL INVARIANTS
 * ============================================================
 *
 * These assertions check the actual resulting state.
 *
 * They do not treat an HTTP 200 response as proof
 * that an inventory operation was correct.
 *
 * Original business invariants are preserved.
 * ============================================================
 */

export function assertConsistentState(
  state: Snapshot,
): void {
  const today = tehranToday();

  const seenMovementIds = new Set<string>();
  const seenAuditIds = new Set<string>();

  /*
   * Audit IDs must be unique.
   */

  for (const event of state.audit) {
    assert.ok(
      !seenAuditIds.has(event.id),
      `Duplicate audit ID ${event.id}`,
    );

    seenAuditIds.add(event.id);
  }

  /*
   * Movement IDs must be unique.
   */

  for (const movement of state.movements) {
    assert.ok(
      !seenMovementIds.has(movement.id),
      `Duplicate movement ID ${movement.id}`,
    );

    seenMovementIds.add(movement.id);
  }

  /*
   * Inventory invariants.
   */

  for (const lot of state.lots) {
    const allocations = state.orders
      .flatMap(
        (item) => item.allocations,
      )
      .filter(
        (item) => item.lot_id === lot.id,
      );

    const held = allocations
      .filter(
        (item) => item.state === "held",
      )
      .reduce(
        (sum, item) =>
          sum + item.quantity,
        0,
      );

    const committed = allocations
      .filter(
        (item) => item.state === "committed",
      )
      .reduce(
        (sum, item) =>
          sum + item.quantity,
        0,
      );

    assert.equal(
      lot.held,
      held,
      `held mismatch for ${lot.batch_code}`,
    );

    assert.equal(
      lot.committed,
      committed,
      `committed mismatch for ${lot.batch_code}`,
    );

    assert.ok(
      lot.on_hand >= held + committed,
      `OVERALLOCATION for ${lot.batch_code}`,
    );

    assert.ok(
      lot.on_hand >= 0,
      `NEGATIVE STOCK for ${lot.batch_code}`,
    );

    const expectedAvailable =
      lot.sellable &&
      lot.expires_on >= today
        ? lot.on_hand - held - committed
        : 0;

    assert.equal(
      lot.available,
      expectedAvailable,
      `available mismatch for ${lot.batch_code}`,
    );

    /*
     * Physical stock must match its movement ledger.
     */

    const movementSum = state.movements
      .filter(
        (item) => item.lot_id === lot.id,
      )
      .reduce(
        (sum, item) =>
          sum + item.delta,
        0,
      );

    assert.equal(
      movementSum,
      lot.on_hand,
      `movement ledger mismatch for ${lot.batch_code}`,
    );
  }

  /*
   * Order invariants.
   */

  for (const order of state.orders) {
    assert.equal(
      orderAudits(
        state,
        order.id,
        "order.created",
      ).length,
      1,
    );

    const itemQuantity =
      order.items.reduce(
        (sum, item) =>
          sum + item.quantity,
        0,
      );

    /*
     * Pending orders must have committed allocations.
     * Shipped orders must have shipped allocations.
     */

    if (
      order.status === "pending" ||
      order.status === "shipped"
    ) {
      const stateName =
        order.status === "pending"
          ? "committed"
          : "shipped";

      const currentQuantity =
        order.allocations
          .filter(
            (item) =>
              item.state === stateName,
          )
          .reduce(
            (sum, item) =>
              sum + item.quantity,
            0,
          );

      assert.equal(
        currentQuantity,
        itemQuantity,
        `allocation mismatch ${order.number}`,
      );
    }

    /*
     * Cancellation must not create physical movements.
     */

    if (order.status === "cancelled") {
      assert.equal(
        order.allocations.filter(
          (allocation) =>
            allocation.state === "committed",
        ).length,
        0,
      );

      assert.equal(
        orderMovements(
          state,
          order.id,
        ).length,
        0,
      );

      assert.equal(
        orderAudits(
          state,
          order.id,
          "order.cancelled",
        ).length,
        1,
      );
    }

    /*
     * Shipment must deduct the ordered quantity
     * and create one shipment audit event.
     */

    if (order.status === "shipped") {
      const outbound =
        orderMovements(
          state,
          order.id,
        ).reduce(
          (sum, item) =>
            sum - item.delta,
          0,
        );

      assert.equal(
        outbound,
        itemQuantity,
        `dispatch quantity mismatch ${order.number}`,
      );

      assert.equal(
        orderAudits(
          state,
          order.id,
          "order.shipped",
        ).length,
        1,
      );
    }
  }
}