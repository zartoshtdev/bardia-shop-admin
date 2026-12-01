import {
  randomUUID,
} from "node:crypto";

import assert from "node:assert/strict";

import {
  test,
} from "../support/isolated-test-setup";

import {
  lotAudits,
  lotById,
  object,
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
 * CONCURRENT IDEMPOTENT INVENTORY ADJUSTMENT
 * ============================================================
 */

export function registerConcurrentInventoryAdjustmentTest(): void {
  test(
    "24 concurrent identical adjustments are applied only once",
    async ({ page, request }) => {
      await openAdmin(page);

      const before = await inspect(request);

      const lot = lotById(
        before,
        before.ids.late,
      );

      const operationId = randomUUID();

      const body = {
        operation_id: operationId,
        delta: 5,
        reason: "Concurrent stock receipt",
      };

      const results = await Promise.all(
        Array.from(
          { length: 24 },
          () =>
            browserApi(
              page,
              "POST",
              `/api/admin/inventory/lots/${lot.id}/adjust`,
              body,
            ),
        ),
      );

      assertAllStatus(results, 200);

      assert.equal(
        results.filter(
          (item) =>
            object(item.body).replayed === false,
        ).length,
        1,
      );

      assert.equal(
        results.filter(
          (item) =>
            object(item.body).replayed === true,
        ).length,
        23,
      );

      const after = await inspect(request);

      assert.equal(
        lotById(after, lot.id).on_hand,
        lot.on_hand + 5,
      );

      assert.equal(
        after.movements.filter(
          (item) =>
            item.operation_id === operationId,
        ).length,
        1,
      );

      assert.equal(
        lotAudits(
          after,
          lot.id,
          "stock.adjusted",
        ).length,
        1,
      );

      /*
       * Same operation_id with different data
       * must be rejected.
       */

      const conflict = await browserApi(
        page,
        "POST",
        `/api/admin/inventory/lots/${lot.id}/adjust`,
        {
          operation_id: operationId,
          delta: 6,
          reason: "Concurrent stock receipt",
        },
      );

      assert.equal(conflict.status, 409);

      assertConsistentState(
        await inspect(request),
      );
    },
  );
}

/*
 * ============================================================
 * PROTECT COMMITTED STOCK
 * ============================================================
 */

export function registerCommittedStockProtectionTest(): void {
  test(
    "Physical decrement cannot consume committed inventory",
    async ({ page, request }) => {
      await openAdmin(page);

      const before = await inspect(request);

      const lot = lotById(
        before,
        before.ids.early,
      );

      const result = await browserApi(
        page,
        "POST",
        `/api/admin/inventory/lots/${lot.id}/adjust`,
        {
          operation_id: randomUUID(),
          delta: -lot.on_hand,
          reason: "Forbidden stock decrement",
        },
      );

      assert.equal(result.status, 409);

      const after = await inspect(request);

      assert.equal(
        lotById(after, lot.id).on_hand,
        lot.on_hand,
      );

      assert.equal(
        lotById(after, lot.id).committed,
        lot.committed,
      );

      assert.equal(
        after.movements.length,
        before.movements.length,
      );

      assertConsistentState(after);
    },
  );
}