/*
 * ============================================================
 * PRODUCTS CRUD — REGRESSION TESTS
 * ============================================================
 *
 * Existing scenarios must remain strict.
 *
 * Important changes:
 * - Category is now a searchable combobox.
 * - Delete confirmation uses a checkbox.
 * - Image gallery no longer has previous/next buttons.
 *
 * All requests go to the isolated mock backend.
 * Never use the real store database for these tests.
 *
 * This file only registers the original tests.
 */

import {
  registerProductCreateTests,
} from "./products-crud-e2e/cases/product-create.cases";

import {
  registerProductDuplicateSkuTests,
} from "./products-crud-e2e/cases/product-duplicate-sku.cases";

import {
  registerProductEditConflictTests,
} from "./products-crud-e2e/cases/product-edit-conflicts.cases";

import {
  registerProductArchiveDeleteTests,
} from "./products-crud-e2e/cases/product-archive-delete.cases";

import {
  registerProductImageUploadTests,
} from "./products-crud-e2e/cases/product-image-upload.cases";

import {
  registerProductVariantTests,
} from "./products-crud-e2e/cases/product-variants.cases";

/*
 * ============================================================
 * REGISTER ORIGINAL TESTS IN ORIGINAL ORDER
 * ============================================================
 */

// 01. Create product
registerProductCreateTests();

// 02. Duplicate SKU
registerProductDuplicateSkuTests();

// 03–05. Edit, stale version and uncertain server result
registerProductEditConflictTests();

// 06–07. Archive and real delete
registerProductArchiveDeleteTests();

// 08. Image upload
registerProductImageUploadTests();

// 09–10. Variants, discount and historical restore
registerProductVariantTests();