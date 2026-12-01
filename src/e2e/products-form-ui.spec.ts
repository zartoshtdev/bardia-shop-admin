/**
 * ============================================================
 * PRODUCT FORM UI REGRESSION TESTS
 * ============================================================
 *
 * Playwright entry point.
 *
 * Test implementations are stored in:
 * ./products-form-ui-e2e/cases/
 *
 * Original test registration order is preserved.
 *
 * Uses the existing isolated products fixture.
 * ============================================================
 */

import {
  registerSearchableCategoryTests,
} from "./products-form-ui-e2e/cases/searchable-category.cases";

import {
  registerCategoryPreservationTests,
} from "./products-form-ui-e2e/cases/category-preservation.cases";

import {
  registerSearchableBrandTests,
} from "./products-form-ui-e2e/cases/searchable-brand.cases";

import {
  registerWithoutBrandTests,
} from "./products-form-ui-e2e/cases/without-brand.cases";

import {
  registerMobileImageGalleryTests,
} from "./products-form-ui-e2e/cases/mobile-image-gallery.cases";

/*
 * ============================================================
 * ORIGINAL TEST REGISTRATION ORDER
 * ============================================================
 */

// 01. Searchable category selection
registerSearchableCategoryTests();

// 02. Category and variant preservation
registerCategoryPreservationTests();

// 03. Searchable brand and keyboard selection
registerSearchableBrandTests();

// 04. Explicit without-brand selection
registerWithoutBrandTests();

// 05. Mobile image gallery
registerMobileImageGalleryTests();
