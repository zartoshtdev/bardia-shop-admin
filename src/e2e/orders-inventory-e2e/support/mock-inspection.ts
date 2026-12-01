import {
  expect,
  type APIRequestContext,
} from "@playwright/test";

import {
  MOCK,
  token,
} from "./isolated-test-setup";

import type {
  Snapshot,
} from "./orders-inventory-test-types";

/*
 * ============================================================
 * MEMORY BACKEND INSPECTION
 * ============================================================
 *
 * Reads the isolated in-memory backend state.
 *
 * Does not connect to PostgreSQL.
 * Does not mutate inventory.
 * Does not modify orders.
 *
 * Original request and assertion behavior
 * are preserved.
 */

export async function inspect(
  request: APIRequestContext,
): Promise<Snapshot> {
  const response = await request.get(
    `${MOCK}/__test__/inspect`,
    {
      params: { token },
      timeout: 10_000,
    },
  );

  expect(
    response.status(),
    "In-memory fixture inspect failed",
  ).toBe(200);

  return (await response.json()) as Snapshot;
}