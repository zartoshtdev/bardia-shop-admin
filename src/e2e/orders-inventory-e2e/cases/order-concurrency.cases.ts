import assert from "node:assert/strict";

import {
  test,
} from "../support/isolated-test-setup";

import {
  lotById,
  object,
  orderAudits,
  orderByNumber,
  orderMovements,
} from "../support/state-queries";

import {
  assertConsistentState,
} from "../support/state-invariants";

import {
  inspect,
} from "../support/mock-inspection";

import {
  browserApi,
} from "../support/browser-bff-client";

import {
  assertAllStatus,
  openAdmin,
} from "../support/page-actions";

/*
 * ============================================================
 * CONCURRENT SHIPPING
 * ============================================================
 */

export function registerConcurrentShippingTest(): void {
  test(
    "24 concurrent shipment requests create one physical dispatch",
    async ({ page, request }) => {
      await openAdmin(page);

      const before = await inspect(request);

      const order = orderByNumber(
        before,
        "TEST-SHIP-001",
      );

      const lot = lotById(
        before,
        before.ids.early,
      );

      const attempts = await Promise.all(
        Array.from(
          { length: 24 },
          () =>
            browserApi(
              page,
              "POST",
              `/api/admin/orders/${order.id}/ship`,
              {
                tracking: "E2E-RACE-001",
              },
            ),
        ),
      );

      assertAllStatus(attempts, 200);

      assert.equal(
        attempts.filter(
          (result) =>
            object(result.body).replayed === false,
        ).length,
        1,
      );

      assert.equal(
        attempts.filter(
          (result) =>
            object(result.body).replayed === true,
        ).length,
        23,
      );

      const after = await inspect(request);

      assert.equal(
        orderByNumber(
          after,
          order.number,
        ).status,
        "shipped",
      );

      assert.equal(
        lotById(after, lot.id).on_hand,
        lot.on_hand - 2,
      );

      assert.equal(
        orderMovements(after, order.id).length,
        1,
      );

      assert.equal(
        orderAudits(
          after,
          order.id,
          "order.shipped",
        ).length,
        1,
      );

      assertConsistentState(after);
    },
  );
}

/*
 * ============================================================
 * CONCURRENT SHIP VS CANCEL
 * ============================================================
 */

export function registerConcurrentShipCancelTest(): void {
  test(
    "Simultaneous ship/cancel has exactly one winner",
    async ({ page, request }) => {
      await openAdmin(page);

      const before = await inspect(request);

      const order = orderByNumber(
        before,
        "TEST-SHIP-001",
      );

      const lot = lotById(
        before,
        before.ids.early,
      );

      const results = await Promise.all([
        browserApi(
          page,
          "POST",
          `/api/admin/orders/${order.id}/ship`,
          {},
        ),

        browserApi(
          page,
          "POST",
          `/api/admin/orders/${order.id}/cancel`,
          {
            reason: "Concurrent cancellation",
          },
        ),
      ]);

      assert.deepEqual(
        results
          .map((item) => item.status)
          .sort(),
        [200, 409],
      );

      const after = await inspect(request);

      const shipped =
        orderByNumber(
          after,
          order.number,
        ).status === "shipped";

      assert.equal(
        lotById(after, lot.id).on_hand,
        lot.on_hand - (shipped ? 2 : 0),
      );

      assert.equal(
        lotById(after, lot.id).committed,
        lot.committed - 2,
      );

      assert.equal(
        orderMovements(after, order.id).length,
        shipped ? 1 : 0,
      );

      assertConsistentState(after);
    },
  );
}