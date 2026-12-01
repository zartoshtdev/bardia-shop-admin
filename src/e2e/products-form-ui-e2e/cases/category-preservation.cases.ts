import { test, expect, ID, uiCalls } from "../../products-fixture";

export function registerCategoryPreservationTests(): void {

/* ==================== 02. CATEGORY PRESERVATION ==================== */

test(
  "ویرایش: Escape و انتخاب دوباره دسته فعلی، اطلاعات را پاک نمی‌کند",
  async ({ page, mock }) => {
    const seed =
      await mock.inspect();

    const product =
      seed.products.find(
        (item) =>
          item.id === ID.cream,
      );

    expect(
      product,
    ).toBeDefined();

    const originalCategoryId =
      product!.category_id;

    await page.goto(
      `/products/${ID.cream}/edit`,
    );

    await expect(
      page.getByRole("heading", {
        name: "ویرایش محصول",
      }),
    ).toBeVisible();

    const category = page.locator(
      "#product-category",
    );

    const originalLabel =
      await category.inputValue();

    expect(
      originalLabel,
    ).not.toBe(
      "انتخاب دسته‌بندی",
    );

    /*
     * Capture an existing variant attribute.
     * Category re-selection must not clear it.
     */
    const shade = page.locator(
      `[id="variant-${ID.creamVariant}-shade"]`,
    );

    const originalShade =
      await shade.inputValue();

    /*
     * Search and cancel.
     */
    await category.fill(
      "دسته-ناموجود-987654",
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
      originalLabel,
    );

    await expect(
      shade,
    ).toHaveValue(
      originalShade,
    );

    /*
     * Re-selecting the same category
     * must not ask for destructive confirmation.
     */
    const unexpectedDialogs:
      string[] = [];

    page.on(
      "dialog",
      (dialog) => {
        unexpectedDialogs.push(
          dialog.message(),
        );

        void dialog.dismiss();
      },
    );

    await category.click();

    const currentOption =
      page.locator(
        `[role="option"][data-option-id="${originalCategoryId}"]`,
      );

    await expect(
      currentOption,
    ).toBeVisible();

    await currentOption.click();

    expect(
      unexpectedDialogs,
    ).toHaveLength(0);

    await expect(
      category,
    ).toHaveValue(
      originalLabel,
    );

    await expect(
      shade,
    ).toHaveValue(
      originalShade,
    );

    /*
     * The submitted product must retain
     * its previous category and variant attributes.
     */
    await page
      .locator("#product-name")
      .fill(
        "کرم با دسته بدون تغییر",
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
      category_id:
        originalCategoryId,

      variants: [
        {
          id: ID.creamVariant,

          options: {
            shade:
              originalShade,
          },
        },
      ],
    });
  },
);

}
