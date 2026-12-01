import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";

import {
  expect,
  test,
} from "@playwright/test";

import type {
  ResetResult,
} from "./orders-inventory-test-types";

/*
 * ============================================================
 * ISOLATED E2E ORIGINS
 * ============================================================
 *
 * These values must remain unchanged.
 *
 * Frontend: 3112
 * Mock Backend: 3199
 *
 * No PostgreSQL.
 * No production backend.
 */

export const UI = "http://127.0.0.1:3112";

export const MOCK = "http://127.0.0.1:3199";

/*
 * ============================================================
 * SHARED TEST SESSION TOKEN
 * ============================================================
 *
 * The original test file uses a module-level token.
 *
 * Keep the same behavior during refactoring.
 *
 * This binding is updated before each test.
 */

export let token = "";

/*
 * ============================================================
 * PLAYWRIGHT HOOK REGISTRATION
 * ============================================================
 *
 * This function registers the original hooks.
 *
 * IMPORTANT:
 *
 * It must be called exactly once from the final
 * Playwright entry file before registering tests.
 *
 * Do not call it from individual case files.
 */

export function registerIsolatedTestSetup(): void {
  /*
   * Verify that the dedicated test environment
   * has been explicitly enabled.
   */

  test.beforeAll(() => {
    assert.equal(
      process.env.ORDERS_INVENTORY_E2E_ONLY,
      "1",
      "Use the dedicated Playwright config and set ORDERS_INVENTORY_E2E_ONLY=1",
    );
  });

  /*
   * Prepare a fresh isolated memory fixture
   * before every test.
   */

  test.beforeEach(async ({ context, request }) => {
    token = randomBytes(32).toString("base64url");

    assert.equal(token.length, 43);

    const reset = await request.post(
      `${MOCK}/__test__/reset`,
      {
        data: { token },
        timeout: 10_000,
      },
    );

    expect(
      reset.status(),
      "Could not reset isolated memory fixture",
    ).toBe(200);

    const fixture =
      (await reset.json()) as ResetResult;

    assert.equal(fixture.orders.length, 3);

    await context.addCookies([
      {
        name: "admin_session_dev",
        value: token,
        url: UI,
        httpOnly: true,
        secure: false,
        sameSite: "Strict",
      },
    ]);
  });
}

/*
 * Export the same Playwright test and assertion
 * functions for all case modules.
 */

export { test, expect };