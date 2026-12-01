import { test, expect, uiCalls } from "../../products-fixture";

export function registerMobileImageGalleryTests(): void {

/* ==================== 05. MOBILE IMAGE GALLERY ==================== */

test(
  "موبایل: حذف قبلی/بعدی و حفظ نمایش و انتخاب عکس اصلی",
  async ({ page, mock }) => {
    await page.setViewportSize({
      width: 375,
      height: 740,
    });

    await page.goto(
      "/products/new",
    );

    const mainGallery = page
      .locator("section")
      .filter({
        has: page.getByText(
          "تصاویر اصلی محصول",
          {
            exact: true,
          },
        ),
      });

    await expect(
      mainGallery,
    ).toHaveCount(1);

    const tinyPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/U7cAAAAASUVORK5CYII=",
      "base64",
    );

    /*
     * Add two local images.
     * No upload should happen yet.
     */
    await mainGallery
      .locator('input[type="file"]')
      .setInputFiles([
        {
          name: "first.png",

          mimeType: "image/png",

          buffer: tinyPng,
        },
        {
          name: "second.png",

          mimeType: "image/png",

          buffer: tinyPng,
        },
      ]);

    const cards =
      mainGallery.locator("li");

    await expect(
      cards,
    ).toHaveCount(2);

    await expect(
      cards.first(),
    ).toContainText(
      "first.png",
    );

    await expect(
      cards.nth(1),
    ).toContainText(
      "second.png",
    );

    /*
     * Removed controls must not exist.
     */
    await expect(
      mainGallery.getByRole(
        "button",
        {
          name: "قبلی",
          exact: true,
        },
      ),
    ).toHaveCount(0);

    await expect(
      mainGallery.getByRole(
        "button",
        {
          name: "بعدی",
          exact: true,
        },
      ),
    ).toHaveCount(0);

    /*
     * Make the second image primary.
     */
    await cards
      .nth(1)
      .getByRole("button", {
        name: "اصلی",
        exact: true,
      })
      .click();

    await expect(
      cards.first(),
    ).toContainText(
      "second.png",
    );

    await expect(
      cards
        .first()
        .getByText(
          "تصویر اصلی",
        ),
    ).toBeVisible();

    await expect(
      cards
        .first()
        .getByRole("button", {
          name: "اصلی",
          exact: true,
        }),
    ).toBeDisabled();

    /*
     * The large preview must still work.
     */
    await cards
      .first()
      .getByRole("button", {
        name: "نمایش",
        exact: true,
      })
      .click();

    const preview = page.getByRole(
      "dialog",
      {
        name:
          "پیش‌نمایش بزرگ تصویر",
      },
    );

    await expect(
      preview,
    ).toBeVisible();

    await preview
      .getByRole("button", {
        name: "بستن پیش‌نمایش",
      })
      .click();

    await expect(
      preview,
    ).not.toBeVisible();

    /*
     * Selecting and rearranging local images
     * must not issue network writes.
     */
    const snapshot =
      await mock.inspect();

    expect(
      uiCalls(
        snapshot,
        "POST",
        "/api/media",
      ),
    ).toHaveLength(0);

    expect(
      uiCalls(
        snapshot,
        "POST",
        "/api/admin/products",
      ),
    ).toHaveLength(0);
  },
);

}
