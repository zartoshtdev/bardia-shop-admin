import {
  test,
  expect,
  ID,
  uiCalls,
} from "../../products-fixture";

import {
  editForm,
} from "../support/product-form-helpers";

export function registerProductVariantTests(): void {
/* ==================== 10. VARIANT AND DISCOUNT ==================== */

test(
  "افزودن تنوع و تخفیف تاریخ‌دار بدون ID ساختگی",
  async ({ page, mock }) => {
    await editForm(page);

    await page
      .getByRole("button", {
        name: "افزودن تنوع",
      })
      .click();

    const skuInput = page
      .locator(
        'input[id^="sku-"]',
      )
      .last();

    const inputId =
      await skuInput.getAttribute(
        "id",
      );

    expect(
      inputId,
    ).not.toBeNull();

    const rowKey =
      inputId!.slice(4);

    await skuInput.fill(
      "CREAM-NEW-002",
    );

    await page
      .locator(`#price-${rowKey}`)
      .fill("170000");

    /*
     * Variant attribute is still a native select.
     * Do not replace this with a combobox interaction.
     */
    await page
      .locator(
        `[id="variant-${rowKey}-shade"]`,
      )
      .selectOption("تیره");

    await page
      .locator(
        `[id="variant-${rowKey}-discount"]`,
      )
      .fill("150000");

    await page
      .locator(
        `[id="variant-${rowKey}-start"]`,
      )
      .fill("2027-10-15T09:00");

    await page
      .locator(
        `[id="variant-${rowKey}-end"]`,
      )
      .fill("2027-10-20T23:00");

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

    const put = uiCalls(
      snapshot,
      "PUT",
      `/api/admin/products/${ID.cream}`,
    )[0];

    const variants = (
      put.body as {
        variants: Array<
          Record<string, unknown>
        >;
      }
    ).variants;

    expect(
      variants,
    ).toHaveLength(2);

    expect(
      variants[0].id,
    ).toBe(
      ID.creamVariant,
    );

    expect(
      variants[1],
    ).not.toHaveProperty(
      "id",
    );

    expect(
      variants[1],
    ).toMatchObject({
      sku: "CREAM-NEW-002",

      options: {
        shade: "تیره",
      },

      discount_price_toman:
        "150000",

      discount_start:
        "2027-10-15T09:00:00+03:30",

      discount_end:
        "2027-10-20T23:00:00+03:30",
    });
  },
);

/* ==================== 11. RESTORE HISTORICAL VARIANT ==================== */

test(
  "بازگردانی تنوع غیرفعال، شناسه قدیمی را حفظ می‌کند",
  async ({ page, mock }) => {
    const products = (
      await mock.inspect()
    ).products;

    const old = structuredClone(
      products[0].variants[0],
    );

    old.id =
      "00000000-0000-4000-8000-000000000409";

    old.sku =
      "CREAM-INACTIVE";

    old.active = false;

    old.options = {
      shade: "تیره",
    };

    products[0].variants.push(
      old,
    );

    await mock.reset({
      products,
    });

    await editForm(page);

    await expect(
      page.getByText(
        "CREAM-INACTIVE",
      ),
    ).toBeVisible();

    await page
      .getByRole("button", {
        name: "بازگرداندن به فرم",
      })
      .click();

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

    const put = uiCalls(
      snapshot,
      "PUT",
      `/api/admin/products/${ID.cream}`,
    )[0];

    const variants = (
      put.body as {
        variants: Array<{
          id?: string;

          active: boolean;
        }>;
      }
    ).variants;

    expect(
      variants,
    ).toContainEqual(
      expect.objectContaining({
        id: old.id,

        active: true,
      }),
    );
  },
);
}
