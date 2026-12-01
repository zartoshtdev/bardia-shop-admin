import { test, expect, ID, uiCalls } from "../../products-fixture";

export function registerSearchableBrandTests(): void {

/* ==================== 03. SEARCHABLE BRAND ==================== */

test(
  "ویرایش: جست‌وجو و انتخاب برند با کیبورد، شناسه صحیح را ذخیره می‌کند",
  async ({ page, mock }) => {
    await page.goto(
      `/products/${ID.cream}/edit`,
    );

    await expect(
      page.getByRole("heading", {
        name: "ویرایش محصول",
      }),
    ).toBeVisible();

    const brand = page.locator(
      "#product-brand",
    );

    await expect(
      brand,
    ).toHaveAttribute(
      "role",
      "combobox",
    );

    await brand.click();

    /*
     * Find a real brand option.
     * The empty "without brand" option is excluded.
     */
    const namedBrand = page
      .locator(
        '[role="option"][data-option-id]:not([data-option-id=""])',
      )
      .first();

    await expect(
      namedBrand,
    ).toBeVisible();

    const firstLabel = (
      await namedBrand.innerText()
    ).trim();

    /*
     * Type the actual brand name.
     */
    await brand.fill(
      firstLabel,
    );

    const firstResult = page
      .locator(
        '[role="option"][data-option-id]:not([data-option-id=""])',
      )
      .first();

    await expect(
      firstResult,
    ).toBeVisible();

    const selectedBrandId =
      await firstResult.getAttribute(
        "data-option-id",
      );

    const selectedBrandLabel = (
      await firstResult.innerText()
    ).trim();

    expect(
      selectedBrandId,
    ).toBeTruthy();

    /*
     * Use keyboard selection.
     */
    await brand.press(
      "ArrowDown",
    );

    await brand.press(
      "Enter",
    );

    await expect(
      brand,
    ).toHaveValue(
      selectedBrandLabel,
    );

    await expect(
      brand,
    ).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    /*
     * Save and verify the UUID in PUT.
     */
    await page
      .locator("#product-name")
      .fill(
        "کرم با برند انتخابی",
      );

    await page
      .getByRole("button", {
        name: "ذخیره تغییرات",
      })
      .click();

    await expect(
      page.getByText(
        "تغییرات محصول با موفقیت ذخیره شدند.",
      ),
    ).toBeVisible();

    const snapshot =
      await mock.inspect();

    const puts = uiCalls(
      snapshot,
      "PUT",
      `/api/admin/products/${ID.cream}`,
    );

    expect(
      puts,
    ).toHaveLength(1);

    expect(
      puts[0].body,
    ).toMatchObject({
      brand_id:
        selectedBrandId,
    });
  },
);

}
