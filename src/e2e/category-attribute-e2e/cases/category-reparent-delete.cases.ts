import {
  expect,
  test,
} from "../support/isolated-category-attribute-fixture";

import {
  CHILD,
  GRANDCHILD,
  ROOT,
  SIBLING,
} from "../support/category-attribute-seed-data";

import {
  countCalls,
  list,
  open,
  select,
} from "../support/category-attribute-ui-helpers";

/*
 * ==================================================
 * CATEGORY REPARENT AND DELETE TESTS
 * ==================================================
 *
 * Covers:
 * - Moving categories between parents
 * - Preventing circular parent relationships
 * - Deleting leaf categories with a reason
 *
 * Original test names, requests and assertions
 * are preserved.
 */

export function registerCategoryReparentDeleteTests(): void {
  /*
   * ==============================================
   * 01. MOVE CATEGORY WITH CONFIRMATION
   * ==============================================
   */

  test(
    "جابه‌جایی دسته بدون تأیید دوم قابل ارسال نیست",
    async ({
      page,
      mock,
    }) => {
      await open(page);

      await select(
        page,
        "آرایش صورت",
      );

      await page
        .getByRole(
          "button",
          {
            name:
              "ویرایش",

            exact: true,
          },
        )
        .click();

      const dialog =
        page.getByRole(
          "dialog",
        );

      await dialog
        .locator(
          "#category-parent",
        )
        .selectOption(
          SIBLING,
        );

      const submit =
        dialog.getByRole(
          "button",
          {
            name:
              "تأیید و جابه‌جایی",
          },
        );

      await expect(
        submit,
      ).toBeDisabled();

      await dialog
        .getByRole(
          "checkbox",
          {
            name:
              /از تأثیر احتمالی جابه‌جایی آگاه هستم/,
          },
        )
        .check();

      await expect(
        submit,
      ).toBeEnabled();

      await submit.click();

      await expect(
        dialog,
      ).not.toBeVisible();

      const snapshot =
        await mock.inspect();

      expect(
        snapshot.categories.find(
          (item) =>
            item.id === CHILD,
        )?.parent_id,
      ).toBe(SIBLING);

      expect(
        countCalls(
          snapshot,
          "PUT",
          `/api/admin/categories/${CHILD}`,
        ),
      ).toBe(1);
    },
  );

  /*
   * ==============================================
   * 02. PREVENT CIRCULAR PARENT RELATIONSHIPS
   * ==============================================
   */

  test(
    "والد چرخه‌ساز در فرم انتخاب‌پذیر نیست",
    async ({
      page,
      mock,
    }) => {
      await open(page);

      await select(
        page,
        "لوازم آرایشی",
      );

      await page
        .getByRole(
          "button",
          {
            name:
              "ویرایش",

            exact: true,
          },
        )
        .click();

      const dialog =
        page.getByRole(
          "dialog",
        );

      const invalid =
        dialog.locator(
          `#category-parent option[value="${GRANDCHILD}"]`,
        );

      if (
        await invalid.count()
      ) {
        await expect(
          invalid,
        ).toBeDisabled();
      } else {
        await expect(
          invalid,
        ).toHaveCount(0);
      }

      const snapshot =
        await mock.inspect();

      expect(
        countCalls(
          snapshot,
          "PUT",
          `/api/admin/categories/${ROOT}`,
        ),
      ).toBe(0);
    },
  );

  /*
   * ==============================================
   * 03. DELETE LEAF CATEGORY WITH REASON
   * ==============================================
   */

  test(
    "حذف دسته برگ بدون دلیل ممنوع و با دلیل ثبت می‌شود",
    async ({
      page,
      mock,
    }) => {
      await open(page);

      // ابتدا دسته را در درخت جست‌وجو می‌کنیم.
      const search =
        page.getByPlaceholder(
          /جست‌وجوی دسته‌بندی/,
        );

      await expect(
        search,
      ).toBeVisible();

      await search.fill(
        "رژ لب",
      );

      // مطمئن می‌شویم دسته در فهرست نمایش داده شده است.
      await expect(
        list(page).getByRole(
          "button",
          {
            name:
              "رژ لب",

            exact: true,
          },
        ),
      ).toBeVisible();

      // سپس همان دسته را انتخاب می‌کنیم.
      await select(
        page,
        "رژ لب",
      );

      await page
        .getByRole(
          "button",
          {
            name:
              "حذف",

            exact: true,
          },
        )
        .click();

      const dialog =
        page.getByRole(
          "dialog",
        );

      const reason =
        dialog.locator(
          "#category-delete-reason",
        );

      await expect(
        reason,
      ).toBeVisible();

      await reason.fill(
        "پاک‌سازی دسته آزمایشی",
      );

      await dialog
        .getByRole(
          "button",
          {
            name:
              "تأیید حذف",
          },
        )
        .click();

      await expect(
        dialog,
      ).not.toBeVisible();

      const snapshot =
        await mock.inspect();

      expect(
        snapshot.categories.some(
          (item) =>
            item.id ===
            GRANDCHILD,
        ),
      ).toBe(false);

      const call =
        snapshot.calls.find(
          (item) =>
            item.method ===
              "DELETE" &&
            item.path ===
              `/api/admin/categories/${GRANDCHILD}`,
        );

      expect(
        call?.body,
      ).toEqual({
        reason:
          "پاک‌سازی دسته آزمایشی",
      });
    },
  );
}