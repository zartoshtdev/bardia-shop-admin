/**
 * ============================================================
 * ORDERS + INVENTORY BEHAVIORAL E2E
 * ============================================================
 *
 * Playwright test entry point.
 *
 * Real browser + real Next.js UI/BFF
 * Isolated, stateful in-memory API
 *
 * NO PostgreSQL
 * NO production backend
 *
 * This suite does not prove:
 * - PostgreSQL transaction atomicity
 * - PostgreSQL locking
 * - Real NestJS SQL behavior
 *
 * Test implementations are located in:
 *
 * ./orders-inventory-e2e/cases/
 *
 * Shared test utilities are located in:
 *
 * ./orders-inventory-e2e/support/
 *
 * All original tests are registered below
 * in their original declaration order.
 * ============================================================
 */

import {
  registerIsolatedTestSetup,
} from "./orders-inventory-e2e/support/isolated-test-setup";

/*
 * ============================================================
 * 01. DIAGNOSTICS
 * ============================================================
 */

import {
  registerMockBffDiagnosticTest,
  registerHydrationDiagnosticTest,
} from "./orders-inventory-e2e/cases/diagnostics.cases";

/*
 * ============================================================
 * 02. ORDERS LIST AND DETAILS
 * ============================================================
 */

import {
  registerOrdersListSearchTest,
  registerOrderDetailsAuditTest,
} from "./orders-inventory-e2e/cases/orders-list-details.cases";

/*
 * ============================================================
 * 03. ORDER LIFECYCLE
 * ============================================================
 */

import {
  registerOrderShippingTest,
  registerOrderCancellationTest,
  registerOrderReallocationTest,
} from "./orders-inventory-e2e/cases/order-lifecycle.cases";

/*
 * ============================================================
 * 04. ORDER CONCURRENCY
 * ============================================================
 */

import {
  registerConcurrentShippingTest,
  registerConcurrentShipCancelTest,
} from "./orders-inventory-e2e/cases/order-concurrency.cases";

/*
 * ============================================================
 * 05. INVENTORY ADJUSTMENTS
 * ============================================================
 */

import {
  registerConcurrentInventoryAdjustmentTest,
  registerCommittedStockProtectionTest,
} from "./orders-inventory-e2e/cases/inventory-adjustments.cases";

/*
 * ============================================================
 * 06. INVENTORY PAGE CONSISTENCY
 * ============================================================
 */

import {
  registerInventoryPageConsistencyTest,
} from "./orders-inventory-e2e/cases/inventory-page-consistency.cases";

/*
 * ============================================================
 * 07. NETWORK RECOVERY
 * ============================================================
 */

import {
  registerOrdersNetworkRecoveryTest,
  registerDelayedOrdersResponseTest,
} from "./orders-inventory-e2e/cases/orders-network-recovery.cases";

/*
 * ============================================================
 * 08. CONCURRENT LOAD PRESSURE
 * ============================================================
 */

import {
  registerMixedLoadPressureTest,
} from "./orders-inventory-e2e/cases/mixed-load-pressure.cases";

/*
 * ============================================================
 * REGISTER ISOLATED TEST SETUP
 * ============================================================
 *
 * IMPORTANT:
 *
 * Register the original Playwright hooks
 * exactly once before registering tests.
 *
 * The setup preserves:
 *
 * - ORDERS_INVENTORY_E2E_ONLY protection
 * - Fresh token before each test
 * - Isolated mock reset
 * - admin_session_dev cookie
 * - Frontend port 3112
 * - Mock backend port 3199
 *
 * Do not register these hooks
 * inside individual case files.
 * ============================================================
 */

registerIsolatedTestSetup();

/*
 * ============================================================
 * REGISTER ORIGINAL TESTS
 * ============================================================
 *
 * All 15 tests are registered in exactly
 * the same declaration order as the
 * original monolithic test file.
 *
 * No test is removed.
 * No test is added.
 * No test is renamed.
 * ============================================================
 */

/*
 * 01.
 * Mock Backend + Next.js BFF Diagnostic
 */

registerMockBffDiagnosticTest();

/*
 * 02.
 * Orders List and Search
 */

registerOrdersListSearchTest();

/*
 * 03.
 * Order Details + Customer Snapshot + Audit
 */

registerOrderDetailsAuditTest();

/*
 * 04.
 * Real UI Shipping
 */

registerOrderShippingTest();

/*
 * 05.
 * Real UI Cancellation
 */

registerOrderCancellationTest();

/*
 * 06.
 * Real UI Reallocation
 */

registerOrderReallocationTest();

/*
 * 07.
 * Concurrent Shipping
 */

registerConcurrentShippingTest();

/*
 * 08.
 * Concurrent Ship vs Cancel
 */

registerConcurrentShipCancelTest();

/*
 * 09.
 * Concurrent Idempotent Inventory Adjustment
 */

registerConcurrentInventoryAdjustmentTest();

/*
 * 10.
 * Protect Committed Stock
 */

registerCommittedStockProtectionTest();

/*
 * 11.
 * Inventory Page + BFF Consistency
 */

registerInventoryPageConsistencyTest();

/*
 * 12.
 * Network Failure + UI Recovery
 */

registerOrdersNetworkRecoveryTest();

/*
 * 13.
 * Delayed Response
 */

registerDelayedOrdersResponseTest();

/*
 * 14.
 * Mixed Concurrent Read/Write Pressure
 */

registerMixedLoadPressureTest();

/*
 * 15.
 * Hydration Diagnostic
 */

registerHydrationDiagnosticTest();