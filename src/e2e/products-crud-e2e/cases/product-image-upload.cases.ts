import {
  test,
  expect,
  uiCalls,
} from "../../products-fixture";

import {
  createForm,
} from "../support/product-form-helpers";

export function registerProductImageUploadTests(): void {
/* ==================== 09. IMAGE UPLOAD ==================== */

test(
  "تصویر ابتدا محلی است و فقط هنگام ذخیره آپلود می‌شود",
  async ({ page, mock }) => {
    await createForm(
      page,
      "MEDIA-001",
    );

    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/U7cAAAAASUVORK5CYII=",
      "base64",
    );

    /*
     * Locate the main product gallery specifically.
     * Variant galleries have their own file inputs.
     */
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

    const fileInput =
      mainGallery.locator(
        'input[type="file"]',
      );

    await expect(
      fileInput,
    ).toHaveCount(1);

    await fileInput.setInputFiles({
      name: "tiny.png",

      mimeType: "image/png",

      buffer: png,
    });

    /*
     * Gallery UI regression checks.
     *
     * Previous/next are intentionally removed.
     * Preview and make-primary must remain.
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

    await expect(
      mainGallery.getByRole(
        "button",
        {
          name: "نمایش",
          exact: true,
        },
      ),
    ).toBeVisible();

    await expect(
      mainGallery.getByRole(
        "button",
        {
          name: "اصلی",
          exact: true,
        },
      ),
    ).toBeDisabled();

    /*
     * Selecting a file must not upload it immediately.
     */
    const before =
      await mock.inspect();

    expect(
      uiCalls(
        before,
        "POST",
        "/api/media",
      ),
    ).toHaveLength(0);

    /*
     * Upload begins only when the product is submitted.
     */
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

    const uploads = uiCalls(
      snapshot,
      "POST",
      "/api/media",
    );

    expect(
      uploads,
    ).toHaveLength(1);

    expect(
      uploads[0].body,
    ).toMatchObject({
      mime: "image/png",
    });

    const creates = uiCalls(
      snapshot,
      "POST",
      "/api/admin/products",
    );

    expect(
      creates,
    ).toHaveLength(1);

    const body = creates[0].body as {
      images: string[];

      variants: Array<{
        images: string[];
      }>;
    };

    /*
     * Main gallery images must be attached
     * to the product, not to its first variant.
     */
    expect(
      body.images,
    ).toHaveLength(1);

    expect(
      body.variants[0].images,
    ).toHaveLength(0);

    expect(
      typeof body.images[0],
    ).toBe("string");
  },
);
}
