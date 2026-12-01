import { expect, test } from "../support/isolated-category-attribute-fixture";

import { ROOT } from "../support/category-attribute-seed-data";

import {
  approveAttribute,
  countCalls,
  createAttributeDialog,
  open,
  select,
} from "../support/category-attribute-ui-helpers";

export function registerAttributeKindsTests(): void {
  for (
    const kind of [
      "text",
      "number",
      "boolean",
      "select",
      "multiselect",
    ] as const
  ) {
    test(
      `ایجاد ویژگی ${kind} با payload معتبر و بدون فیلد اضافی`,
      async ({ page, mock }) => {
        await open(page);
        await select(page, "لوازم آرایشی");

        const key = `test_${kind}`;

        const dialog = await createAttributeDialog(
          page,
          key,
          `ویژگی ${kind}`,
        );

        await dialog
          .locator("#attribute-kind")
          .selectOption(kind);

        if (
          kind === "select" ||
          kind === "multiselect"
        ) {
          let choice = dialog.locator(
            "#attribute-choice-0",
          );

          if ((await choice.count()) === 0) {
            await dialog
              .getByRole("button", {
                name: "افزودن گزینه",
              })
              .click();

            choice = dialog.locator(
              "#attribute-choice-0",
            );
          }

          await choice.fill("گزینه اول");
        }

        if (kind === "number") {
          await dialog
            .locator("#attribute-unit")
            .fill("cm");
        }

        await approveAttribute(dialog);

        await dialog
          .getByRole("button", {
            name: "ایجاد ویژگی",
          })
          .click();

        await expect(dialog).not.toBeVisible();

        const snapshot = await mock.inspect();

        const created = snapshot.attributes.find(
          (item) => item.key === key,
        );

        expect(created).toBeDefined();
        expect(created?.category_id).toBe(ROOT);
        expect(created?.kind).toBe(kind);

        const sent = snapshot.calls.find(
          (item) =>
            item.method === "POST" &&
            item.path === "/api/admin/attributes",
        );

        expect(sent?.body).toMatchObject({
          category_id: ROOT,
          key,
          kind,
        });

        expect(
          Object.keys(sent?.body ?? {}).sort(),
        ).toEqual(
          [
            "active",
            "category_id",
            "choices",
            "filterable",
            "is_variant",
            "key",
            "kind",
            "label",
            "position",
            "required",
            "unit",
          ].sort(),
        );

        expect(created?.choices).toEqual(
          kind === "select" ||
            kind === "multiselect"
            ? ["گزینه اول"]
            : [],
        );
      },
    );
  }
}

export function registerDuplicateAttributeChoicesTest(): void {
  test(
    "گزینه‌های تکراری در ویژگی انتخابی به سرور نمی‌رسند",
    async ({ page, mock }) => {
      await open(page);
      await select(page, "لوازم آرایشی");

      const dialog = await createAttributeDialog(
        page,
        "test_choices",
        "انتخاب رنگ",
      );

      await dialog
        .locator("#attribute-kind")
        .selectOption("select");

      let first = dialog.locator(
        "#attribute-choice-0",
      );

      if ((await first.count()) === 0) {
        await dialog
          .getByRole("button", {
            name: "افزودن گزینه",
          })
          .click();

        first = dialog.locator(
          "#attribute-choice-0",
        );
      }

      await first.fill("تکراری");

      await dialog
        .getByRole("button", {
          name: "افزودن گزینه",
        })
        .click();

      await dialog
        .locator("#attribute-choice-1")
        .fill("تکراری");

      await approveAttribute(dialog);

      await dialog
        .getByRole("button", {
          name: "ایجاد ویژگی",
        })
        .click();

      await expect(dialog).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        countCalls(
          snapshot,
          "POST",
          "/api/admin/attributes",
        ),
      ).toBe(0);
    },
  );
}

export function registerAttributeRateLimitTest(): void {
  test(
    "محدودیت نرخ ۴۲۹ در ایجاد ویژگی، هیچ تعریف ناقصی باقی نمی‌گذارد",
    async ({ page, mock }) => {
      await mock.rule({
        method: "POST",
        path: "/api/admin/attributes",
        status: 429,
        code: "RATE_LIMIT",
        message: "Too many requests",
      });

      await open(page);
      await select(page, "لوازم آرایشی");

      const dialog = await createAttributeDialog(
        page,
        "rate_limited",
        "ویژگی محدودشده",
      );

      await approveAttribute(dialog);

      await dialog
        .getByRole("button", {
          name: "ایجاد ویژگی",
        })
        .click();

      await expect(dialog).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        snapshot.attributes.some(
          (item) => item.key === "rate_limited",
        ),
      ).toBe(false);

      expect(
        countCalls(
          snapshot,
          "POST",
          "/api/admin/attributes",
        ),
      ).toBe(1);
    },
  );
}