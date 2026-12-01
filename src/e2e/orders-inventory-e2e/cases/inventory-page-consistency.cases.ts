import {
  randomUUID,
} from "node:crypto";

import assert from "node:assert/strict";

import {
  expect,
  test,
} from "../support/isolated-test-setup";

import {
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

import type {
  Lot,
} from "../support/orders-inventory-test-types";

/*
 * ============================================================
 * INVENTORY PAGE + BFF CONSISTENCY
 * ============================================================
 *
 * Preserve the original responsive table locator.
 *
 * The desktop table and mobile cards may contain
 * the same batch name.
 *
 * The original test intentionally selects
 * the visible desktop table cell.
 */

export function registerInventoryPageConsistencyTest(): void {
  test(
    "Inventory page and BFF reflect physical-stock changes",
    async ({ page, request }) => {
      const before = await inspect(request);

      const lot = lotById(
        before,
        before.ids.early,
      );

      await page.goto("/inventory", {
        waitUntil: "domcontentloaded",
      });

      /*
       * InventoryTable renders two responsive layouts:
       *
       * Mobile: hidden on desktop
       * Desktop: visible on desktop
       *
       * getByText("TEST-EARLY").first() previously selected
       * the hidden mobile element.
       *
       * Use the actual table row and accessible cell.
       */

      const earlyLotCell = page
        .getByRole("table")
        .getByRole("row")
        .filter({
          hasText: "TEST-EARLY",
        })
        .getByRole("cell", {
          name: "TEST-EARLY",
          exact: true,
        });

      await expect(
        earlyLotCell,
        "The inventory batch must be visible in the table",
      ).toBeVisible();

      /*
       * Adjust physical inventory through real Next.js BFF.
       */

      const adjusted = await browserApi(
        page,
        "POST",
        `/api/admin/inventory/lots/${lot.id}/adjust`,
        {
          operation_id: randomUUID(),
          delta: 7,
          reason: "Stock receipt",
        },
      );

      assert.equal(adjusted.status, 200);

      /*
       * Verify the independent memory state.
       */

      const after = await inspect(request);

      assert.equal(
        lotById(after, lot.id).on_hand,
        lot.on_hand + 7,
      );

      /*
       * Reload the real inventory page.
       * Playwright locators resolve against the new DOM.
       */

      await page.reload();

      await expect(
        earlyLotCell,
        "The batch must remain visible after reload",
      ).toBeVisible();

      /*
       * Verify the updated inventory through BFF.
       */

      const result = await browserApi(
        page,
        "GET",
        "/api/admin/inventory/lots?page=1&limit=20&sort=newest",
      );

      assert.equal(result.status, 200);

      const lots = object(
        result.body,
      ).items as Lot[];

      assert.equal(
        lots.find(
          (item) => item.id === lot.id,
        )?.on_hand,
        lot.on_hand + 7,
      );

      /*
       * Keep every original consistency invariant.
       */

      assertConsistentState(after);
    },
  );
}