import assert from "node:assert/strict";

import {
  expect,
  type Page,
} from "@playwright/test";

import type {
  HttpResult,
} from "./orders-inventory-test-types";

/*
 * ============================================================
 * OPEN ORDERS MANAGEMENT
 * ============================================================
 */

export async function openAdmin(
  page: Page,
): Promise<void> {
  await page.goto("/orders", {
    waitUntil: "domcontentloaded",
  });

  await expect(
    page.getByRole("heading", {
      name: "مدیریت سفارش‌ها",
    }),
  ).toBeVisible();
}

/*
 * ============================================================
 * OPEN ORDER DETAILS
 * ============================================================
 */

export async function openOrder(
  page: Page,
  id: string,
): Promise<void> {
  await page.goto(`/orders/${id}`, {
    waitUntil: "domcontentloaded",
  });

  await expect(
    page.getByRole("button", {
      name: "ثبت ارسال",
      exact: true,
    }),
  ).toBeVisible();
}

/*
 * ============================================================
 * CONFIRM PHYSICAL SHIPPING
 * ============================================================
 */

export async function confirmPhysicalShipping(
  page: Page,
): Promise<void> {
  const confirm = page.getByRole("button", {
    name: "تأیید ثبت ارسال فیزیکی",
  });

  await expect(confirm).toBeVisible();

  const checkbox = page.getByRole("checkbox", {
    name: /اقلام و سری‌های بالا را بررسی کردم/,
  });

  if (await checkbox.count()) {
    await checkbox.check();
  } else {
    const visible = page.locator(
      'input[type="checkbox"]:visible',
    );

    assert.ok(
      await visible.count(),
      "Missing physical-packing confirmation",
    );

    await visible.last().check();
  }

  await expect(confirm).toBeEnabled();

  await confirm.click();
}

/*
 * ============================================================
 * ASSERT ALL HTTP RESPONSE STATUSES
 * ============================================================
 */

export function assertAllStatus(
  results: HttpResult[],
  expected: number,
): void {
  const actual = results.map(
    (result) => result.status,
  );

  assert.ok(
    actual.every(
      (status) => status === expected,
    ),
    `Expected every status ${expected}, got ${JSON.stringify(actual)}`,
  );
}