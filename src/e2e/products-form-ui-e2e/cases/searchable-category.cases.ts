import { test, expect, ID, uiCalls } from "../../products-fixture";

export function registerSearchableCategoryTests(): void {

/* ==================== 01. SEARCHABLE CATEGORY ==================== */

test(
  "ایجاد محصول: جست‌وجوی دسته فقط پس از انتخاب، شناسه را ثبت می‌کند",
  async ({ page, mock }) => {
    await page.goto(
      "/products/new",
    );

    await expect(
      page.getByRole("heading", {
        name: "ایجاد محصول جدید",
      }),
    ).toBeVisible();

    const category = page.locator(
      "#product-category",
    );

    await expect(
      category,
    ).toHaveAttribute(
      "role",
      "combobox",
    );

    await expect(
      category,
    ).toHaveValue(
      "انتخاب دسته‌بندی",
    );

    /*
     * Typing an unmatched query
     * must not change the selected category.
     */
    await category.fill(
      "عبارت-ناموجود-987654",
    );

    await expect(
      page.getByText(
        "نتیجه‌ای پیدا نشد.",
        {
          exact: true,
        },
      ),
    ).toBeVisible();

    await category.press(
      "Escape",
    );

    await expect(
      category,
    ).toHaveValue(
      "انتخاب دسته‌بندی",
    );

    /*
     * Find the exact fixture category.
     */
    await category.click();

    const matchingCategory =
      page.locator(
        `[role="option"][data-option-id="${ID.category}"]`,
      );

    await expect(
      matchingCategory,
    ).toBeVisible();

    const categoryLabel = (
      await matchingCategory.innerText()
    ).trim();

    /*
     * Search by the displayed category path.
     */
    await category.fill(
      categoryLabel,
    );

    await expect(
      matchingCategory,
    ).toBeVisible();

    await matchingCategory.click();

    await expect(
      category,
    ).toHaveValue(
      categoryLabel,
    );

    await expect(
      category,
    ).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    /*
     * Confirm that the actual UUID,
     * not the visible text,
     * reaches the product API.
     */
    await page
      .locator("#product-name")
      .fill(
        "محصول انتخاب دسته با جست‌وجو",
      );

    await page
      .locator(
        "#sku-initial-variant",
      )
      .fill(
        "SEARCH-CAT-001",
      );

    await page
      .locator(
        "#price-initial-variant",
      )
      .fill(
        "120000",
      );

    await page
      .getByRole("button", {
        name: "ثبت محصول",
      })
      .click();

    await expect(page).toHaveURL(
      /\/products\?q=/,
    );

    const snapshot =
      await mock.inspect();

    const creates = uiCalls(
      snapshot,
      "POST",
      "/api/admin/products",
    );

    expect(
      creates,
    ).toHaveLength(1);

    expect(
      creates[0].body,
    ).toMatchObject({
      category_id: ID.category,

      name:
        "محصول انتخاب دسته با جست‌وجو",

      variants: [
        {
          sku: "SEARCH-CAT-001",
        },
      ],
    });
  },
);

}
