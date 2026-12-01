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
} from "../support/state-queries";

import {
  assertConsistentState,
} from "../support/state-invariants";

import {
  inspect,
} from "../support/mock-inspection";

import {
  openAdmin,
} from "../support/page-actions";

/*
 * ============================================================
 * MIXED CONCURRENT PRESSURE
 * ============================================================
 *
 * Browser -> Next.js BFF -> Memory backend
 *
 * Default:
 * 80 writes
 * 240 reads
 * 16 concurrent workers
 *
 * Tests:
 * - HTTP success
 * - Physical inventory conservation
 * - Movement count
 * - Audit count
 * - Final state consistency
 * - P95 latency
 *
 * Does NOT measure PostgreSQL performance.
 */

export function registerMixedLoadPressureTest(): void {
  test(
    "Mixed concurrent read/write pressure preserves inventory and audit",
    async ({ page, request }) => {
      test.setTimeout(240_000);

      await openAdmin(page);

      const before = await inspect(request);

      const lot = lotById(
        before,
        before.ids.late,
      );

      const writes = Number(
        process.env.E2E_LOAD_WRITES || 80,
      );

      const reads = Number(
        process.env.E2E_LOAD_READS || 240,
      );

      const concurrency = Number(
        process.env.E2E_LOAD_CONCURRENCY || 16,
      );

      assert.ok(
        Number.isInteger(writes) &&
          writes >= 1 &&
          writes <= 1000,
      );

      assert.ok(
        Number.isInteger(reads) &&
          reads >= 1 &&
          reads <= 3000,
      );

      assert.ok(
        Number.isInteger(concurrency) &&
          concurrency >= 1 &&
          concurrency <= 32,
      );

      type Operation = {
        method: string;
        route: string;
        body?: Record<string, unknown>;
      };

      const operations: Operation[] = [];

      /*
       * Prepare stock mutations.
       */

      for (let i = 0; i < writes; i++) {
        operations.push({
          method: "POST",
          route:
            `/api/admin/inventory/lots/${lot.id}/adjust`,
          body: {
            operation_id: randomUUID(),
            delta: 1,
            reason: `Pressure receipt ${i}`,
          },
        });
      }

      /*
       * Prepare read operations.
       */

      for (let i = 0; i < reads; i++) {
        operations.push({
          method: "GET",
          route:
            i % 3 === 0
              ? "/api/admin/orders?page=1&limit=20&sort=newest"
              : i % 3 === 1
                ? "/api/admin/inventory/lots?page=1&limit=20&sort=newest"
                : `/api/admin/audit?entity=lot&entity_id=${lot.id}&page=1&limit=20&sort=newest`,
        });
      }

      const started = performance.now();

      /*
       * Send controlled concurrent requests.
       *
       * IMPORTANT:
       * Every request includes the BFF security header.
       */

      const results = await page.evaluate(
        async ({ operations, concurrency }) => {
          let cursor = 0;

          const out: Array<{
            status: number;
            duration: number;
            hasJson: boolean;
          }> = [];

          async function worker() {
            while (cursor < operations.length) {
              const index = cursor++;

              const operation = operations[index];

              const began = performance.now();

              const headers: Record<string, string> = {
                "X-Requested-With": "XMLHttpRequest",
              };

              if (operation.body !== undefined) {
                headers["Content-Type"] =
                  "application/json";
              }

              const response = await fetch(
                operation.route,
                {
                  method: operation.method,
                  credentials: "same-origin",
                  headers,
                  body:
                    operation.body === undefined
                      ? undefined
                      : JSON.stringify(
                          operation.body,
                        ),
                  signal:
                    AbortSignal.timeout(45_000),
                  cache: "no-store",
                },
              );

              let hasJson = false;

              try {
                await response.json();
                hasJson = true;
              } catch {
                /*
                 * Invalid JSON is reported as failure.
                 */
              }

              out[index] = {
                status: response.status,
                duration:
                  performance.now() - began,
                hasJson,
              };
            }
          }

          await Promise.all(
            Array.from(
              { length: concurrency },
              () => worker(),
            ),
          );

          return out;
        },
        {
          operations,
          concurrency,
        },
      );

      /*
       * Verify HTTP results.
       */

      assert.equal(
        results.length,
        writes + reads,
      );

      const failures = results.filter(
        (item) =>
          item.status !== 200 || !item.hasJson,
      );

      assert.equal(
        failures.length,
        0,
        `Failed HTTP responses: ${JSON.stringify(
          failures.slice(0, 10),
        )}`,
      );

      /*
       * Read fresh state independently
       * from the memory backend.
       */

      const after = await inspect(request);

      assert.equal(
        lotById(after, lot.id).on_hand,
        lot.on_hand + writes,
      );

      /*
       * Verify Audit count.
       */

      const auditIncrease =
        lotAudits(
          after,
          lot.id,
          "stock.adjusted",
        ).length -
        lotAudits(
          before,
          lot.id,
          "stock.adjusted",
        ).length;

      assert.equal(
        auditIncrease,
        writes,
      );

      /*
       * Verify Movement count.
       */

      const newMovements = after.movements.filter(
        (movement) =>
          movement.lot_id === lot.id &&
          !before.movements.some(
            (old) => old.id === movement.id,
          ),
      );

      assert.equal(
        newMovements.length,
        writes,
      );

      assert.ok(
        newMovements.every(
          (item) => item.delta === 1,
        ),
      );

      /*
       * Verify global consistency.
       */

      assertConsistentState(after);

      /*
       * Calculate P95 latency.
       */

      const durations = results
        .map((item) => item.duration)
        .sort((a, b) => a - b);

      const index = Math.min(
        durations.length - 1,
        Math.ceil(durations.length * 0.95) - 1,
      );

      const p95 = durations[index];

      const threshold = Number(
        process.env.E2E_UI_P95_LIMIT_MS || 15000,
      );

      const seconds =
        (performance.now() - started) / 1000;

      const summary = {
        writes,
        reads,
        concurrency,
        seconds: Number(seconds.toFixed(2)),
        p95_ms: Math.round(p95),
        failure_count: failures.length,
        final_on_hand:
          lotById(after, lot.id).on_hand,
        movement_count: newMovements.length,
        audit_count: auditIncrease,
      };

      console.log(
        "[PRESSURE]",
        JSON.stringify(summary),
      );

      assert.ok(
        p95 <= threshold,
        `P95=${Math.round(p95)}ms > ${threshold}ms`,
      );
    },
  );
}