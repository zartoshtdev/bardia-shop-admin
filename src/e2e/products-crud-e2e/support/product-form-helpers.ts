import type { Page } from "@playwright/test";

import {
  expect,
  ID,
} from "../../products-fixture";

/* ==================== 01. HELPERS ==================== */

export function formAlert(
  page: Page,
  text: string | RegExp,
) {
  return page
    .getByRole("alert")
    .filter({
      hasText: text,
    });
}

export async function createForm(
  page: Page,
  sku = "NEW-001",
) {
  await page.goto("/products/new");

  await expect(
    page.getByRole("heading", {
      name: "ایجاد محصول جدید",
    }),
  ).toBeVisible();

  await page
    .locator("#product-name")
    .fill("محصول جدید آزمایشی");

  /*
   * Searchable category selector.
   *
   * The test selects the exact category UUID.
   * It must not depend on the order of suggestions.
   */
  const category = page.locator(
    "#product-category",
  );

  await expect(category).toHaveAttribute(
    "role",
    "combobox",
  );

  await category.click();

  const categoryOption = page.locator(
    `[role="option"][data-option-id="${ID.category}"]`,
  );

  await expect(
    categoryOption,
  ).toBeVisible();

  const categoryLabel = (
    await categoryOption.innerText()
  ).trim();

  await category.fill(
    categoryLabel,
  );

  await expect(
    categoryOption,
  ).toBeVisible();

  await categoryOption.click();

  await expect(
    category,
  ).toHaveValue(
    categoryLabel,
  );

  await page
    .locator("#sku-initial-variant")
    .fill(sku);

  await page
    .locator("#price-initial-variant")
    .fill("120000");

  await expect(
    page.getByRole("button", {
      name: "ثبت محصول",
    }),
  ).toBeEnabled();
}

export async function editForm(
  page: Page,
  id = ID.cream,
) {
  await page.goto(
    `/products/${id}/edit`,
  );

  await expect(
    page.getByRole("heading", {
      name: "ویرایش محصول",
    }),
  ).toBeVisible();

  await expect(
    page.locator("#product-name"),
  ).toHaveValue(
    id === ID.cream
      ? "کرم آزمایشی"
      : "ضدآفتاب آزمایشی",
  );
}
