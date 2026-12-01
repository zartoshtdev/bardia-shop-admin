import assert from "node:assert/strict";

import {
  expect,
  test,
  MOCK,
  token,
} from "../support/isolated-test-setup";

import {
  lotById,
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
  openOrder,
  confirmPhysicalShipping,
} from "../support/page-actions";

/*
 * ============================================================
 * REAL UI SHIPPING
 * ============================================================
 */

export function registerOrderShippingTest(): void {
  test(
    "UI shipping decrements physical stock exactly once",
    async ({ page, request }) => {
      const before = await inspect(request);

      const order = orderByNumber(
        before,
        "TEST-SHIP-001",
      );

      const lot = lotById(
        before,
        before.ids.early,
      );

      await openOrder(page, order.id);

      await page
        .getByRole("button", {
          name: "ثبت ارسال",
          exact: true,
        })
        .click();

      await confirmPhysicalShipping(page);

      await expect
        .poll(
          async () =>
            orderByNumber(
              await inspect(request),
              "TEST-SHIP-001",
            ).status,
        )
        .toBe("shipped");

      const after = await inspect(request);

      assert.equal(
        lotById(after, lot.id).on_hand,
        lot.on_hand - 2,
      );

      assert.equal(
        lotById(after, lot.id).committed,
        lot.committed - 2,
      );

      assert.equal(
        orderMovements(after, order.id).length,
        1,
      );

      assert.equal(
        orderMovements(after, order.id)[0].delta,
        -2,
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

      await page.reload();

      await expect(
        page.getByText("ارسال‌شده").first(),
      ).toBeVisible();
    },
  );
}

/*
 * ============================================================
 * REAL UI CANCELLATION
 * ============================================================
 */

export function registerOrderCancellationTest(): void {
  test(
    "UI cancellation releases commitment without physical movement",
    async ({ page, request }) => {
      const before = await inspect(request);

      const order = orderByNumber(
        before,
        "TEST-CANCEL-002",
      );

      const lot = lotById(
        before,
        before.ids.early,
      );

      await openOrder(page, order.id);

      await page
        .getByRole("button", {
          name: "لغو سفارش",
          exact: true,
        })
        .click();

      await page
        .getByLabel("دلیل لغو سفارش")
        .fill("لغو به درخواست مشتری آزمایشی");

      await page
        .getByRole("button", {
          name: "تأیید لغو سفارش",
        })
        .click();

      await expect
        .poll(
          async () =>
            orderByNumber(
              await inspect(request),
              "TEST-CANCEL-002",
            ).status,
        )
        .toBe("cancelled");

      const after = await inspect(request);

      assert.equal(
        lotById(after, lot.id).on_hand,
        lot.on_hand,
      );

      assert.equal(
        lotById(after, lot.id).committed,
        lot.committed - 1,
      );

      assert.equal(
        orderMovements(after, order.id).length,
        0,
      );

      assert.equal(
        orderAudits(
          after,
          order.id,
          "order.cancelled",
        ).length,
        1,
      );

      assert.equal(
        orderByNumber(
          after,
          order.number,
        ).reason,
        "لغو به درخواست مشتری آزمایشی",
      );

      assertConsistentState(after);
    },
  );
}

/*
 * ============================================================
 * REAL UI REALLOCATION
 * ============================================================
 */

export function registerOrderReallocationTest(): void {
  test(
    "UI reallocation moves commitments, never physical stock",
    async ({ page, request }) => {
      const before = await inspect(request);

      const order = orderByNumber(
        before,
        "TEST-REALLOCATE-003",
      );

      const early = lotById(
        before,
        before.ids.early,
      );

      const late = lotById(
        before,
        before.ids.late,
      );

      /*
       * Make the early lot unsellable
       * using the isolated test control endpoint.
       */

      const forced = await request.post(
        `${MOCK}/__test__/force-lot`,
        {
          data: {
            token,
            lot_id: early.id,
            sellable: false,
          },
        },
      );

      expect(forced.status()).toBe(200);

      await openOrder(page, order.id);

      await page
        .getByRole("button", {
          name: "تخصیص مجدد",
          exact: true,
        })
        .click();

      await page
        .getByLabel("دلیل تخصیص مجدد")
        .fill("سری قبلی غیرفعال شد");

      await page
        .getByRole("button", {
          name: "تأیید تخصیص مجدد موجودی",
        })
        .click();

      await expect
        .poll(
          async () =>
            orderAudits(
              await inspect(request),
              order.id,
              "order.reallocated",
            ).length,
        )
        .toBe(1);

      const after = await inspect(request);

      const committed = orderByNumber(
        after,
        order.number,
      ).allocations.filter(
        (allocation) =>
          allocation.state === "committed",
      );

      assert.equal(committed.length, 1);
      assert.equal(committed[0].lot_id, late.id);
      assert.equal(committed[0].quantity, 2);

      /*
       * Reallocation must not change on_hand.
       */

      assert.equal(
        lotById(after, early.id).on_hand,
        early.on_hand,
      );

      assert.equal(
        lotById(after, late.id).on_hand,
        late.on_hand,
      );

      /*
       * Commitment moves from one lot to another.
       */

      assert.equal(
        lotById(after, early.id).committed,
        early.committed - 2,
      );

      assert.equal(
        lotById(after, late.id).committed,
        late.committed + 2,
      );

      assert.equal(
        orderMovements(after, order.id).length,
        0,
      );

      assertConsistentState(after);
    },
  );
}