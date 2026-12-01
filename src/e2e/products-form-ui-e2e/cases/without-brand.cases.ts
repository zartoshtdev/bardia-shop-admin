import { test, expect, ID, uiCalls } from "../../products-fixture";

export function registerWithoutBrandTests(): void {

/* ==================== 04. WITHOUT BRAND ==================== */

test(
  "ویرایش: گزینه بدون برند دقیقاً مقدار null ذخیره می‌کند",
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

    await brand.click();

    await page
      .locator(
        '[role="option"][data-option-id=""]',
      )
      .click();

    await expect(
      brand,
    ).toHaveValue(
      "بدون برند",
    );

    await page
      .locator("#product-name")
      .fill(
        "کرم بدون برند",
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
      brand_id: null,
    });
  },
);

}
