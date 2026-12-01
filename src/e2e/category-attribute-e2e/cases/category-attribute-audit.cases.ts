import { randomUUID } from "node:crypto";

import { expect, test } from "../support/isolated-category-attribute-fixture";

import {
  COLOR,
  NOW,
  REMOVED,
} from "../support/category-attribute-seed-data";

import { open } from "../support/category-attribute-ui-helpers";

import type {
  AuditEvent,
} from "../support/category-attribute-test-types";

export function registerDeletedCategoryAuditTest(): void {
  test(
    "تاریخچه دسته حذف‌شده با UUID دستی قابل دریافت است",
    async ({ page, mock }) => {
      await mock.reset({
        audit: [
          {
            id: randomUUID(),
            actor: "e2e-admin",
            action: "delete",
            entity: "categories",
            entity_id: REMOVED,
            before_value: {
              name: "دسته حذف‌شده",
            },
            after_value: null,
            reason: "آزمایش",
            created_at: NOW,
          },
        ],
      });

      await open(page);

      await page
        .locator("#audit-lookup-mode")
        .selectOption({
          label: "جست‌وجو با شناسه UUID",
        });

      await page
        .locator("#audit-manual-id")
        .fill(REMOVED);

      await expect(
        page.getByRole("heading", {
          name: "رویدادهای ثبت‌شده",
        }),
      ).toBeVisible();

      await expect
        .poll(async () => {
          const state = await mock.inspect();

          return state.calls.some(
            (call) =>
              call.path.includes("/api/admin/audit?") &&
              call.path.includes(`entity_id=${REMOVED}`) &&
              call.path.includes("entity=categories"),
          );
        })
        .toBe(true);
    },
  );
}

export function registerInvalidAuditUuidTest(): void {
  test(
    "UUID دستی نامعتبر بدون ارسال درخواست تاریخچه رد می‌شود",
    async ({ page, mock }) => {
      await open(page);

      await page
        .locator("#audit-lookup-mode")
        .selectOption({
          label: "جست‌وجو با شناسه UUID",
        });

      await page
        .locator("#audit-manual-id")
        .fill("not-a-uuid");

      await expect(
        page.getByText(
          "شناسه واردشده UUID معتبر نیست.",
        ),
      ).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        snapshot.calls.some(
          (call) =>
            call.path.includes("entity_id=not-a-uuid"),
        ),
      ).toBe(false);
    },
  );
}

export function registerAuditPaginationStressTest(): void {
  test(
    "تاریخچه حجیم و صفحه‌بندی بدون تکرار صفحه اول",
    async ({ page, mock }) => {
      test.setTimeout(90_000);

      const audit: AuditEvent[] = Array.from(
        { length: 65 },
        (_, index) => ({
          id: randomUUID(),
          actor: "e2e-admin",
          action: `stress_action_${index}`,
          entity: "categories",
          entity_id: REMOVED,
          before_value: {
            version: index,
          },
          after_value: {
            version: index + 1,
          },
          reason: null,
          created_at: new Date(
            Date.parse(NOW) - index * 1000,
          ).toISOString(),
        }),
      );

      await mock.reset({
        audit,
      });

      await open(page);

      await page
        .locator("#audit-lookup-mode")
        .selectOption({
          label: "جست‌وجو با شناسه UUID",
        });

      await page
        .locator("#audit-manual-id")
        .fill(REMOVED);

      const next = page.getByRole("button", {
        name: "بعدی",
        exact: true,
      });

      await expect(next).toBeEnabled();

      await next.click();

      await expect
        .poll(async () => {
          const snapshot = await mock.inspect();

          return snapshot.calls.some(
            (call) =>
              call.path.startsWith("/api/admin/audit?") &&
              call.path.includes("page=2"),
          );
        })
        .toBe(true);

      await expect(next).toBeEnabled();

      await next.click();

      await expect
        .poll(async () => {
          const snapshot = await mock.inspect();

          return snapshot.calls.some(
            (call) =>
              call.path.startsWith("/api/admin/audit?") &&
              call.path.includes("page=3"),
          );
        })
        .toBe(true);
    },
  );
}

export function registerAttributeAuditEntityTest(): void {
  test(
    "تاریخچه ویژگی با entity مفرد ارسال می‌شود",
    async ({ page, mock }) => {
      await mock.reset({
        audit: [
          {
            id: randomUUID(),
            actor: "e2e-admin",
            action: "update",
            entity: "attribute",
            entity_id: COLOR,
            before_value: {
              active: true,
            },
            after_value: {
              active: false,
            },
            reason: null,
            created_at: NOW,
          },
        ],
      });

      await open(page);

      await page
        .locator("#audit-mode")
        .selectOption({
          label: "تغییرات ویژگی",
        });

      await page
        .locator("#audit-lookup-mode")
        .selectOption({
          label: "جست‌وجو با شناسه UUID",
        });

      await page
        .locator("#audit-manual-id")
        .fill(COLOR);

      await expect
        .poll(async () => {
          const snapshot = await mock.inspect();

          return snapshot.calls.some(
            (call) =>
              call.path.startsWith("/api/admin/audit?") &&
              call.path.includes("entity=attribute") &&
              call.path.includes(`entity_id=${COLOR}`),
          );
        })
        .toBe(true);
    },
  );
}