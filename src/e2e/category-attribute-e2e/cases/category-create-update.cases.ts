import {
  expect,
  test,
} from "../support/isolated-category-attribute-fixture";

import {
  ROOT,
  SIBLING,
} from "../support/category-attribute-seed-data";

import {
  countCalls,
  createCategoryDialog,
  list,
  open,
  select,
} from "../support/category-attribute-ui-helpers";

/*
 * ==================================================
 * CATEGORY CREATE AND UPDATE TESTS
 * ==================================================
 *
 * Covers:
 * - Creating root categories
 * - Creating child categories
 * - Updating category name and position
 *
 * Original test names, requests and assertions
 * are preserved.
 */

export function registerCategoryCreateUpdateTests(): void {
  /*
   * ==============================================
   * 01. CREATE ROOT CATEGORY
   * ==============================================
   */

  test(
    "ساخت دسته اصلی، بدنه درخواست و دریافت مجدد فهرست",
    async ({
      page,
      mock,
    }) => {
      await open(page);

      const dialog =
        await createCategoryDialog(
          page,
          "عطر جدید",
        );

      await dialog
        .locator(
          "#category-position",
        )
        .fill("4");

      await dialog
        .getByRole(
          "button",
          {
            name:
              "ایجاد دسته",
          },
        )
        .click();

      await expect(
        dialog,
      ).not.toBeVisible();

      await expect(
        list(page).getByRole(
          "button",
          {
            name:
              "عطر جدید",

            exact: true,
          },
        ),
      ).toBeVisible();

      const snapshot =
        await mock.inspect();

      const call =
        snapshot.calls.find(
          (item) =>
            item.method ===
              "POST" &&
            item.path ===
              "/api/admin/categories",
        );

      expect(
        call?.body,
      ).toEqual({
        name:
          "عطر جدید",

        parent_id: null,

        position: 4,
      });

      expect(
        snapshot.categories.some(
          (item) =>
            item.name ===
            "عطر جدید",
        ),
      ).toBe(true);
    },
  );

  /*
   * ==============================================
   * 02. CREATE CHILD CATEGORY
   * ==============================================
   */

  test(
    "ایجاد زیرشاخه در والد انتخاب‌شده",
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
              "زیرشاخه جدید",
          },
        )
        .click();

      const dialog =
        page.getByRole(
          "dialog",
        );

      await dialog
        .locator(
          "#category-name",
        )
        .fill(
          "سایه چشم",
        );

      await dialog
        .getByRole(
          "button",
          {
            name:
              "ایجاد دسته",
          },
        )
        .click();

      await expect(
        dialog,
      ).not.toBeVisible();

      const snapshot =
        await mock.inspect();

      const added =
        snapshot.categories.find(
          (item) =>
            item.name ===
            "سایه چشم",
        );

      expect(
        added?.parent_id,
      ).toBe(ROOT);
    },
  );

  /*
   * ==============================================
   * 03. UPDATE CATEGORY NAME AND POSITION
   * ==============================================
   */

  test(
    "ویرایش نام و ترتیب فقط یک PUT ارسال می‌کند",
    async ({
      page,
      mock,
    }) => {
      await open(page);

      await select(
        page,
        "مراقبت پوست",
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
          "#category-name",
        )
        .fill(
          "مراقبت تخصصی پوست",
        );

      await dialog
        .locator(
          "#category-position",
        )
        .fill("8");

      await dialog
        .getByRole(
          "button",
          {
            name:
              "ذخیره تغییرات",
          },
        )
        .click();

      await expect(
        dialog,
      ).not.toBeVisible();

      const snapshot =
        await mock.inspect();

      expect(
        countCalls(
          snapshot,
          "PUT",
          `/api/admin/categories/${SIBLING}`,
        ),
      ).toBe(1);

      expect(
        snapshot.categories.find(
          (item) =>
            item.id ===
            SIBLING,
        ),
      ).toMatchObject({
        name:
          "مراقبت تخصصی پوست",

        position: 8,

        parent_id: null,
      });
    },
  );
}