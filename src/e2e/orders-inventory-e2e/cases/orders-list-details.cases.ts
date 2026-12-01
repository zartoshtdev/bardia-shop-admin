import assert from "node:assert/strict";

import {
  expect,
  test,
} from "../support/isolated-test-setup";

import {
  object,
  orderByNumber,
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
  openAdmin,
  openOrder,
} from "../support/page-actions";

import type {
  Audit,
} from "../support/orders-inventory-test-types";

/*
 * ============================================================
 * ORDERS LIST AND SEARCH
 * ============================================================
 */

export function registerOrdersListSearchTest(): void {
  test(
    "Orders list displays BFF data and supports search",
    async ({ page, request }) => {
      await openAdmin(page);

      for (const number of [
        "TEST-SHIP-001",
        "TEST-CANCEL-002",
        "TEST-REALLOCATE-003",
      ]) {
        await expect(
          page.getByText(number).first(),
        ).toBeVisible();
      }

      await page
        .getByLabel("جست‌وجو")
        .fill("TEST-CANCEL-002");

      await page
        .getByRole("button", {
          name: "اعمال جست‌وجو",
        })
        .click();

      await expect(
        page.getByText("TEST-CANCEL-002").first(),
      ).toBeVisible();

      await expect(
        page.getByText("TEST-SHIP-001"),
      ).toHaveCount(0);

      assertConsistentState(
        await inspect(request),
      );
    },
  );
}

/*
 * ============================================================
 * ORDER DETAILS + CUSTOMER SNAPSHOT + AUDIT
 * ============================================================
 */

export function registerOrderDetailsAuditTest(): void {
  test(
    "Order details show customer snapshot and order audit",
    async ({ page, request }) => {
      const state = await inspect(request);

      const order = orderByNumber(
        state,
        "TEST-SHIP-001",
      );

      await openOrder(page, order.id);

      await expect(
        page.getByText(
          "لطفاً قبل از ارسال تماس بگیرید.",
        ),
      ).toBeVisible();

      await expect(
        page.getByText(
          "خیابان آزمایش، پلاک ۱۲",
        ),
      ).toBeVisible();

      const result = await browserApi(
        page,
        "GET",
        `/api/admin/audit?entity=order&entity_id=${order.id}&page=1&limit=20&sort=newest`,
      );

      assert.equal(result.status, 200);

      const events = object(
        result.body,
      ).items as Audit[];

      assert.ok(
        events.some(
          (event) => event.action === "order.created",
        ),
      );

      assertConsistentState(
        await inspect(request),
      );
    },
  );
}