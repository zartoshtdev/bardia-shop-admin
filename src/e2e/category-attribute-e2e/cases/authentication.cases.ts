import {
  expect,
  test,
} from "../support/isolated-category-attribute-fixture";

import {
  open,
} from "../support/category-attribute-ui-helpers";

/*
 * ==========================================
 * AUTHENTICATION TEST CASES
 * ==========================================
 *
 * Register the original authentication tests
 * using the shared isolated fixture.
 *
 * Test names, assertions and mock behavior
 * are preserved.
 */

export function registerAuthenticationTests(): void {
  /*
   * ======================================
   * 01. VALID ADMIN SESSION
   * ======================================
   */

  test(
    "نشست معتبر فقط از Mock Backend عبور می‌کند",
    async ({
      page,
      mock,
    }) => {
      await open(page);

      const snapshot =
        await mock.inspect();

      expect(
        snapshot.calls.some(
          (call) =>
            call.path ===
            "/api/auth/owner/me",
        ),
      ).toBe(true);

      expect(
        snapshot.calls.some(
          (call) =>
            call.path ===
            "/api/admin/categories",
        ),
      ).toBe(true);
    },
  );

  /*
   * ======================================
   * 02. MISSING SESSION COOKIE
   * ======================================
   */

  test(
    "بدون کوکی، صفحه مدیریت در دسترس نیست",
    async ({
      page,
      context,
    }) => {
      await context.clearCookies();

      await page.goto(
        "/categories",
      );

      await expect(
        page,
      ).toHaveURL(
        /\/login(?:\?|$)/,
      );

      await expect(
        page.getByRole(
          "heading",
          {
            name:
              "مدیریت دسته‌بندی‌ها",
          },
        ),
      ).toHaveCount(0);
    },
  );

  /*
   * ======================================
   * 03. UNAUTHORIZED ADMIN ACCESS
   * ======================================
   */

  test(
    "ردشدن نقش مدیر از سمت سرور مانع نمایش صفحه می‌شود",
    async ({
      page,
      mock,
    }) => {
      await mock.reset({
        authorized: false,
      });

      await page.goto(
        "/categories",
      );

      await expect(
        page.getByRole(
          "heading",
          {
            name:
              "مدیریت دسته‌بندی‌ها",
          },
        ),
      ).toHaveCount(0);
    },
  );
}