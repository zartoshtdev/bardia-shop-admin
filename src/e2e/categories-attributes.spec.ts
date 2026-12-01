/*
 * ==================================================
 * CATEGORY & ATTRIBUTE E2E TEST SUITE
 * ==================================================
 *
 * Playwright entry point.
 *
 * All test implementations are organized by
 * responsibility in category-attribute-e2e/cases.
 *
 * This file only registers the existing tests
 * in their original declaration order.
 *
 * Configuration:
 * playwright.categories.config.ts
 *
 * Isolated frontend: 127.0.0.1:3101
 * Mock backend:      127.0.0.1:3199
 *
 * Do not register tests directly in this file.
 * ==================================================
 */

import {
  registerAuthenticationTests,
} from "./category-attribute-e2e/cases/authentication.cases";

import {
  registerCategoryCreateUpdateTests,
} from "./category-attribute-e2e/cases/category-create-update.cases";

import {
  registerCategoryReparentDeleteTests,
} from "./category-attribute-e2e/cases/category-reparent-delete.cases";

import {
  registerDuplicateCategoryTest,
  registerCategoryRetryConflictTest,
  registerCategoryNetworkFailureTest,
  registerCategoryListServerErrorTest,
  registerDeletedCategoryUpdateTest,
} from "./category-attribute-e2e/cases/category-api-conflicts.cases";

import {
  registerCategoryValidationBoundaryTest,
  registerCategoryDeleteDependencyConflictTest,
} from "./category-attribute-e2e/cases/category-validation-dependencies.cases";

import {
  registerAttributeKindsTests,
  registerDuplicateAttributeChoicesTest,
  registerAttributeRateLimitTest,
} from "./category-attribute-e2e/cases/attribute-create-validation.cases";

import {
  registerInheritedAttributeTest,
  registerRetireAttributeTest,
  registerAttributeDuplicateConflictTest,
} from "./category-attribute-e2e/cases/attribute-inheritance-lifecycle.cases";

import {
  registerDeletedCategoryAuditTest,
  registerInvalidAuditUuidTest,
  registerAuditPaginationStressTest,
  registerAttributeAuditEntityTest,
} from "./category-attribute-e2e/cases/category-attribute-audit.cases";

import {
  registerDoubleSubmissionStressTest,
  registerStaleCategoryResponseTest,
  registerRapidCategorySelectionStressTest,
} from "./category-attribute-e2e/cases/async-concurrency.cases";

import {
  registerLargeCategorySearchTest,
  registerDeepCategoryHierarchyTest,
  registerLargeAttributeDatasetTest,
} from "./category-attribute-e2e/cases/large-catalog-stress.cases";

import {
  registerCategoryXssProtectionTest,
} from "./category-attribute-e2e/cases/xss-escaping.cases";

/*
 * ==================================================
 * REGISTER ORIGINAL TESTS
 * ==================================================
 *
 * IMPORTANT:
 *
 * Registration order matches the original
 * categories-attributes.spec.ts file.
 *
 * Do not reorder these registrations during
 * structural refactoring.
 *
 * Playwright may execute tests in parallel
 * according to its existing configuration.
 * ==================================================
 */

// 01. Authentication
registerAuthenticationTests();

// 02. Create and update categories
registerCategoryCreateUpdateTests();

// 03. Reparent and delete categories
registerCategoryReparentDeleteTests();

// 04. Duplicate category
registerDuplicateCategoryTest();

// 05. Concurrent category conflict
registerCategoryRetryConflictTest();

// 06. Network failure
registerCategoryNetworkFailureTest();

// 07. Attribute kinds
registerAttributeKindsTests();

// 08. Inherited attributes
registerInheritedAttributeTest();

// 09. Retire attribute
registerRetireAttributeTest();

// 10. Attribute duplicate conflict
registerAttributeDuplicateConflictTest();

// 11. Deleted category audit
registerDeletedCategoryAuditTest();

// 12. Invalid audit UUID
registerInvalidAuditUuidTest();

// 13. Double submission protection
registerDoubleSubmissionStressTest();

// 14. Stale response protection
registerStaleCategoryResponseTest();

// 15. Category validation boundaries
registerCategoryValidationBoundaryTest();

// 16. Duplicate attribute choices
registerDuplicateAttributeChoicesTest();

// 17. Large category search
registerLargeCategorySearchTest();

// 18. Rapid category selection
registerRapidCategorySelectionStressTest();

// 19. Audit pagination
registerAuditPaginationStressTest();

// 20. XSS protection
registerCategoryXssProtectionTest();

// 21. Category list server error recovery
registerCategoryListServerErrorTest();

// 22. Category deletion dependency conflict
registerCategoryDeleteDependencyConflictTest();

// 23. Missing category during update
registerDeletedCategoryUpdateTest();

// 24. Attribute rate limiting
registerAttributeRateLimitTest();

// 25. Attribute audit entity
registerAttributeAuditEntityTest();

// 26. Deep category hierarchy
registerDeepCategoryHierarchyTest();

// 27. Large attribute dataset
registerLargeAttributeDatasetTest();