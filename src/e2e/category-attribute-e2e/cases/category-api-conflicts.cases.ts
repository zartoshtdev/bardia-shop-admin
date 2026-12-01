import { expect, test } from "../support/isolated-category-attribute-fixture";

import { SIBLING } from "../support/category-attribute-seed-data";

import {
  countCalls,
  createCategoryDialog,
  list,
  open,
  select,
} from "../support/category-attribute-ui-helpers";

export function registerDuplicateCategoryTest(): void {
  test(
    "پاسخ DUPLICATE، فرم را حفظ می‌کند و موفقیت جعلی نشان نمی‌دهد",
    async ({ page, mock }) => {
      await mock.rule({
        method: "POST",
        path: "/api/admin/categories",
        status: 409,
        code: "DUPLICATE",
        message: "Duplicate category",
        field: "name",
      });

      await open(page);

      const dialog = await createCategoryDialog(page, "تکراری");

      await dialog
        .getByRole("button", { name: "ایجاد دسته" })
        .click();

      await expect(dialog).toBeVisible();

      await expect(
        dialog.getByText(
          "نام این دسته در سطح انتخاب‌شده تکراری است.",
        ),
      ).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        snapshot.categories.some(
          (item) => item.name === "تکراری",
        ),
      ).toBe(false);

      expect(
        countCalls(snapshot, "POST", "/api/admin/categories"),
      ).toBe(1);
    },
  );
}

export function registerCategoryRetryConflictTest(): void {
  test(
    "خطای RETRY مانع ارسال دوباره تا بازخوانی می‌شود",
    async ({ page, mock }) => {
      await mock.rule({
        method: "POST",
        path: "/api/admin/categories",
        status: 409,
        code: "RETRY",
        message: "Concurrent operation",
      });

      await open(page);

      const dialog = await createCategoryDialog(
        page,
        "تعارض هم‌زمان",
      );

      await dialog
        .getByRole("button", { name: "ایجاد دسته" })
        .click();

      await expect(
        dialog.getByRole("button", {
          name: "بستن و بازخوانی",
        }),
      ).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        countCalls(snapshot, "POST", "/api/admin/categories"),
      ).toBe(1);

      expect(
        snapshot.categories.some(
          (item) => item.name === "تعارض هم‌زمان",
        ),
      ).toBe(false);
    },
  );
}

export function registerCategoryNetworkFailureTest(): void {
  test(
    "قطع درخواست از مرورگر، نتیجه نامعلوم و قفل ارسال مجدد ایجاد می‌کند",
    async ({ page, mock }) => {
      await open(page);

      await page.route(
        "**/api/admin/categories",
        async (route) => {
          if (route.request().method() === "POST") {
            await route.abort("failed");
          } else {
            await route.continue();
          }
        },
      );

      const dialog = await createCategoryDialog(
        page,
        "شبکه نامطمئن",
      );

      await dialog
        .getByRole("button", { name: "ایجاد دسته" })
        .click();

      await expect(
        dialog.getByRole("button", {
          name: "بستن و بازخوانی",
        }),
      ).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        countCalls(snapshot, "POST", "/api/admin/categories"),
      ).toBe(0);
    },
  );
}

export function registerCategoryListServerErrorTest(): void {
  test(
    "خطای ۵۰۰ در خواندن دسته‌ها نباید صفحه را خراب کند",
    async ({ page, mock }) => {
      await mock.rule({
        method: "GET",
        path: "/api/admin/categories",
        status: 500,
        code: "INTERNAL_ERROR",
        message: "Simulated server failure",
      });

      await page.goto("/categories");

      await expect(
        page.getByRole("heading", {
          name: "مدیریت دسته‌بندی‌ها",
        }),
      ).toBeVisible();

      await page
        .getByRole("button", {
          name: "بازخوانی",
          exact: true,
        })
        .first()
        .click();

      await expect(
        list(page).getByRole("button", {
          name: "لوازم آرایشی",
          exact: true,
        }),
      ).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        countCalls(snapshot, "GET", "/api/admin/categories"),
      ).toBeGreaterThanOrEqual(2);
    },
  );
}

export function registerDeletedCategoryUpdateTest(): void {
  test(
    "ویرایش دسته حذف‌شده با ۴۰۴، فرم را بدون اعلام موفقیت باز نگه می‌دارد",
    async ({ page, mock }) => {
      await mock.rule({
        method: "PUT",
        path: `/api/admin/categories/${SIBLING}`,
        status: 404,
        code: "NOT_FOUND",
        message: "Category was deleted",
      });

      await open(page);
      await select(page, "مراقبت پوست");

      await page
        .getByRole("button", {
          name: "ویرایش",
          exact: true,
        })
        .click();

      const dialog = page.getByRole("dialog");

      await dialog
        .locator("#category-name")
        .fill("دسته ناپدیدشده");

      await dialog
        .getByRole("button", {
          name: "ذخیره تغییرات",
        })
        .click();

      await expect(dialog).toBeVisible();

      await expect(
        dialog.getByText(
          "دسته موردنظر دیگر وجود ندارد. فهرست را بازخوانی کنید.",
        ),
      ).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        snapshot.categories.find(
          (item) => item.id === SIBLING,
        )?.name,
      ).toBe("مراقبت پوست");
    },
  );
}