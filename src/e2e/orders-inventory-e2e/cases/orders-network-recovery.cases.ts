import assert from "node:assert/strict";

import {
  expect,
  test,
} from "../support/isolated-test-setup";

import {
  assertConsistentState,
} from "../support/state-invariants";

import {
  inspect,
} from "../support/mock-inspection";

/*
 * ============================================================
 * NETWORK FAILURE + UI RECOVERY
 * ============================================================
 *
 * Fail every initial GET until the UI shows an error.
 *
 * Preserve a genuine network failure, not HTTP 503.
 *
 * Recover only through the visible retry button.
 */

export function registerOrdersNetworkRecoveryTest(): void {
  test(
    "Orders list recovers after transient network failure",
    async ({ page, request }) => {
      let networkDown = true;

      let interruptedRequests = 0;
      let recoveredRequests = 0;

      /*
       * Intercept only the orders-list GET requests.
       *
       * React development effects may issue more than
       * one initial GET. All of them must fail while
       * networkDown is true.
       */

      await page.route(
        "**/api/admin/orders?**",
        async (route) => {
          if (
            route.request().method() !== "GET"
          ) {
            await route.continue();
            return;
          }

          if (networkDown) {
            interruptedRequests += 1;

            await route.abort("failed");
            return;
          }

          recoveredRequests += 1;

          await route.continue();
        },
      );

      /*
       * Open the real orders page.
       */

      await page.goto("/orders", {
        waitUntil: "domcontentloaded",
      });

      /*
       * browser-client converts a network failure into
       * ApiError("Network unavailable.").
       *
       * The real OrdersManager renders that message.
       */

      await expect(
        page.getByText("Network unavailable."),
        "The orders UI must display the network error",
      ).toBeVisible();

      assert.ok(
        interruptedRequests > 0,
        "No orders GET request was interrupted",
      );

      /*
       * Verify that the UI offers a retry action.
       */

      const retryButton = page.getByRole(
        "button",
        {
          name: "تلاش مجدد",
        },
      );

      await expect(
        retryButton,
      ).toBeVisible();

      await expect(
        retryButton,
      ).toBeEnabled();

      /*
       * Restore the connection immediately before
       * clicking the actual UI retry button.
       */

      networkDown = false;

      await retryButton.click();

      /*
       * Verify a real order is shown after recovery.
       */

      await expect(
        page.getByText("TEST-SHIP-001").first(),
        "Orders must load after the user clicks retry",
      ).toBeVisible();

      /*
       * The retry must actually issue a new GET.
       */

      assert.ok(
        recoveredRequests > 0,
        "Retry did not issue a new orders GET request",
      );

      /*
       * The error state must disappear.
       */

      await expect(
        page.getByText("Network unavailable."),
      ).toHaveCount(0);

      /*
       * A temporary network failure must not corrupt
       * inventory, movements or audit.
       */

      assertConsistentState(
        await inspect(request),
      );
    },
  );
}

/*
 * ============================================================
 * DELAYED RESPONSE
 * ============================================================
 */

export function registerDelayedOrdersResponseTest(): void {
  test(
    "Delayed response shows loading then real result",
    async ({ page, request }) => {
      let delayed = false;

      await page.route(
        "**/api/admin/orders?**",
        async (route) => {
          if (!delayed) {
            delayed = true;

            await new Promise(
              (resolve) =>
                setTimeout(resolve, 1800),
            );
          }

          await route.continue();
        },
      );

      await page.goto("/orders", {
        waitUntil: "domcontentloaded",
      });

      await expect(
        page.getByText(
          "در حال دریافت سفارش‌ها...",
        ),
      ).toBeVisible();

      await expect(
        page.getByText("TEST-SHIP-001").first(),
      ).toBeVisible();

      assert.equal(delayed, true);

      assertConsistentState(
        await inspect(request),
      );
    },
  );
}