import assert from "node:assert/strict";

import type {
  Page,
} from "@playwright/test";

import type {
  HttpResult,
} from "./orders-inventory-test-types";

/*
 * ============================================================
 * REAL NEXT.JS BFF REQUEST HELPER
 * ============================================================
 *
 * The real frontend sends:
 *
 * X-Requested-With: XMLHttpRequest
 *
 * The Next.js BFF requires this header
 * for mutations.
 *
 * We reproduce the real client behavior.
 *
 * We do NOT disable security checks.
 */

export async function browserApi(
  page: Page,
  method: string,
  route: string,
  body?: Record<string, unknown>,
): Promise<HttpResult> {
  assert.ok(
    route.startsWith("/api/admin/"),
    `Unexpected API path: ${route}`,
  );

  return page.evaluate(
    async ({ method, route, body }) => {
      const headers: Record<string, string> = {
        "X-Requested-With": "XMLHttpRequest",
      };

      if (body !== undefined) {
        headers["Content-Type"] = "application/json";
      }

      const response = await fetch(route, {
        method,
        credentials: "same-origin",
        headers,
        body:
          body === undefined
            ? undefined
            : JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(45_000),
      });

      let data: unknown = null;

      try {
        data = await response.json();
      } catch {
        /*
         * Keep invalid JSON as null.
         * Assertions must detect invalid responses.
         */
      }

      return {
        status: response.status,
        body: data,
      };
    },
    { method, route, body },
  );
}