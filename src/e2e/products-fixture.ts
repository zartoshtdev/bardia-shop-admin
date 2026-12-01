/**
 * Products E2E Fixture
 *
 * Backward-compatible entry point.
 *
 * Existing test imports remain unchanged.
 * Isolated mock backend only.
 */

export {
  UI,
  ID,
} from "./products-fixture-modules/fixture-identifiers";

export type {
  Product,
} from "./products-fixture-modules/product-model";

export {
  seedProducts,
} from "./products-fixture-modules/product-seed";

export type {
  Rule,
  Call,
  Snapshot,
  Mock,
} from "./products-fixture-modules/mock-contracts";

export {
  test,
} from "./products-fixture-modules/isolated-products-test";

export {
  expect,
} from "@playwright/test";

export {
  uiCalls,
} from "./products-fixture-modules/ui-call-queries";
