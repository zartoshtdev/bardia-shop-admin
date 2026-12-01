"use client";

import type {
  AttributeFormDraft,
} from "../../shared/lib/attribute-form";

import type {
  DraftChangeHandler,
  FieldErrorReader,
} from "./attribute-dialog-types";

import {
  INPUT_CLASS,
} from "./attribute-dialog-config";

type Props = {
  draft: AttributeFormDraft;
  busy: boolean;
  blocked: boolean;
  fieldError: FieldErrorReader;
  changeDraft: DraftChangeHandler;
};

export function AttributeUnitSettings({
  draft,
  busy,
  blocked,
  fieldError,
  changeDraft,
}: Props) {
  return (
    <>
          <div className="space-y-2">
            <label
              htmlFor="attribute-unit"
              className="block text-sm font-semibold text-ink"
            >
              واحد اندازه‌گیری
            </label>

            <input
              id="attribute-unit"
              type="text"
              maxLength={30}
              value={draft.unit}
              disabled={busy || blocked}
              aria-invalid={Boolean(
                fieldError("unit"),
              )}
              onChange={(event) =>
                changeDraft(
                  "unit",
                  event.target.value,
                )
              }
              placeholder="مثلاً میلی‌لیتر؛ اختیاری"
              className={INPUT_CLASS}
            />

            <p className="text-xs text-muted">
              اگر واحدی وجود ندارد، خالی بگذارید.
            </p>

            {fieldError("unit") && (
              <p
                role="alert"
                className="text-sm text-red-700"
              >
                {fieldError("unit")}
              </p>
            )}
          </div>

          <div className="space-y-4 rounded-xl border border-border p-4">
            <h3 className="text-sm font-bold text-ink">
              تنظیمات ویژگی
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  {
                    key: "required",
                    label: "ویژگی اجباری",
                    hint: "هنگام انتشار محصول باید مقدار داشته باشد.",
                  },
                  {
                    key: "filterable",
                    label: "قابل فیلتر",
                    hint: "برای استفاده در فیلترهای محصولات.",
                  },
                  {
                    key: "is_variant",
                    label: "ویژگی تنوع",
                    hint: "مقدار آن به تنوع محصول تعلق دارد.",
                  },
                  {
                    key: "active",
                    label: "فعال",
                    hint: "با غیرفعال‌کردن، تعریف بازنشسته می‌شود.",
                  },
                ] as const
              ).map((setting) => (
                <label
                  key={setting.key}
                  className="flex cursor-pointer items-start gap-3 rounded-xl bg-canvas p-3"
                >
                  <input
                    type="checkbox"
                    checked={draft[setting.key]}
                    disabled={busy || blocked}
                    onChange={(event) =>
                      changeDraft(
                        setting.key,
                        event.target.checked,
                      )
                    }
                    className="mt-1 size-4 accent-brand"
                  />

                  <span className="space-y-1">
                    <span className="block text-sm font-semibold text-ink">
                      {setting.label}
                    </span>

                    <span className="block text-xs leading-6 text-muted">
                      {setting.hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {fieldError("is_variant") && (
              <p
                role="alert"
                className="text-sm text-red-700"
              >
                {fieldError("is_variant")}
              </p>
            )}
          </div>
    </>
  );
}
