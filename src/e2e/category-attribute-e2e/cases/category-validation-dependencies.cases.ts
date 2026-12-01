import { expect, test } from "../support/isolated-category-attribute-fixture";

import {
  CHILD,
  GRANDCHILD,
} from "../support/category-attribute-seed-data";

import {
  countCalls,
  createCategoryDialog,
  open,
  select,
} from "../support/category-attribute-ui-helpers";

export function registerCategoryValidationBoundaryTest(): void {
  test(
    "اعتبارسنجی مرزی دسته، درخواست نامعتبر به سرور نمی‌فرستد",
    async ({ page, mock }) => {
      await open(page);

      const dialog = await createCategoryDialog(page, "موقت");

      await dialog
        .locator("#category-name")
        .fill("x".repeat(101));

      const enteredName = await dialog
        .locator("#category-name")
        .inputValue();

      if (enteredName.length > 100) {
        await dialog
          .getByRole("button", {
            name: "ایجاد دسته",
          })
          .click();

        await expect(dialog).toBeVisible();
      } else {
        expect(enteredName.length).toBeLessThanOrEqual(100);
      }

      let snapshot = await mock.inspect();

      expect(
        countCalls(snapshot, "POST", "/api/admin/categories"),
      ).toBe(0);

      await dialog
        .locator("#category-name")
        .fill("دسته سالم");

      await dialog
        .locator("#category-position")
        .fill("10001");

      await dialog
        .getByRole("button", {
          name: "ایجاد دسته",
        })
        .click();

      await expect(dialog).toBeVisible();

      snapshot = await mock.inspect();

      expect(
        countCalls(snapshot, "POST", "/api/admin/categories"),
      ).toBe(0);
    },
  );
}

export function registerCategoryDeleteDependencyConflictTest(): void {
  test(
    "حذف دسته وابسته با IN_USE رد می‌شود و داده باقی می‌ماند",
    async ({ page, mock }) => {
      await open(page);
      await select(page, "آرایش صورت");

      const deleteButton = page.getByRole("button", {
        name: "حذف",
        exact: true,
      });

      if (await deleteButton.isEnabled()) {
        await deleteButton.click();

        const dialog = page.getByRole("dialog");

        await dialog
          .locator("#category-delete-reason")
          .fill("تست وابستگی");

        await dialog
          .getByRole("button", {
            name: "تأیید حذف",
          })
          .click();

        await expect(dialog).toBeVisible();
      }

      const snapshot = await mock.inspect();

      expect(
        snapshot.categories.some(
          (item) => item.id === CHILD,
        ),
      ).toBe(true);

      expect(
        snapshot.categories.some(
          (item) => item.id === GRANDCHILD,
        ),
      ).toBe(true);

      expect(
        countCalls(
          snapshot,
          "DELETE",
          `/api/admin/categories/${CHILD}`,
        ),
      ).toBeLessThanOrEqual(1);
    },
  );
}