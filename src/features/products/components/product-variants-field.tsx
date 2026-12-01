"use client";

import { Plus, Trash2 } from "lucide-react";

import type { ProductAttributeValues } from "../schemas/product-schema";

import {
  createEmptyVariant,
  type ProductAttributeDefinition,
  type ProductVariantFormRow,
} from "../shared/lib/product-form-mapper";

import { ProductImagesField } from "./product-images-field";

import { ProductDiscountFields } from "./product-discount-fields";

type AttributeFieldsProps = {
  definitions: ProductAttributeDefinition[];
  values: ProductAttributeValues;
  onChange: (values: ProductAttributeValues) => void;
  disabled?: boolean;
  prefix: string;
  published?: boolean;
};

export function ProductAttributeFields({
  definitions,
  values,
  onChange,
  disabled = false,
  prefix,
  published = false,
}: AttributeFieldsProps) {
  function changeValue(key: string, value: ProductAttributeValues[string] | undefined) {
    const next = { ...values };

    if (value === undefined) {
      delete next[key];
    } else {
      next[key] = value;
    }

    onChange(next);
  }

  if (definitions.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-canvas p-4 text-sm leading-7 text-muted">
        ویژگی فعالی برای این بخش تعریف نشده است.
      </p>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {definitions.map((definition) => {
        const id = `${prefix}-${definition.key}`;

        const value = values[definition.key];

        const label = (
          <span className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 align-middle">
            <span className="min-w-0 whitespace-normal break-words leading-7 [overflow-wrap:anywhere]">
              {definition.label}
            </span>

            {definition.required && (
              <span
                className={[
                  "inline-flex shrink-0 items-center",
                  "whitespace-nowrap rounded-full",
                  "border px-2.5 py-0.5",
                  "text-[11px] font-semibold leading-5",
                  "tracking-normal",
                  published
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-amber-200 bg-amber-50 text-amber-800",
                ].join(" ")}
              >
                {published ? "الزامی" : "الزامی هنگام انتشار"}
              </span>
            )}
          </span>
        );

        if (definition.kind === "boolean") {
          return (
            <div key={definition.key} className="space-y-2">
              <label htmlFor={id} className="block text-sm font-semibold text-ink">
                {label}
              </label>

              <select
                id={id}
                disabled={disabled}
                value={typeof value === "boolean" ? String(value) : ""}
                onChange={(event) => {
                  const next = event.target.value;

                  changeValue(definition.key, next === "" ? undefined : next === "true");
                }}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              >
                <option value="">انتخاب نشده</option>

                <option value="true">بله</option>

                <option value="false">خیر</option>
              </select>
            </div>
          );
        }

        if (definition.kind === "select") {
          return (
            <div key={definition.key} className="space-y-2">
              <label htmlFor={id} className="block text-sm font-semibold text-ink">
                {label}
              </label>

              <select
                id={id}
                disabled={disabled}
                value={typeof value === "string" ? value : ""}
                onChange={(event) => changeValue(definition.key, event.target.value || undefined)}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              >
                <option value="">انتخاب کنید</option>

                {definition.choices.map((choice) => (
                  <option key={choice} value={choice}>
                    {choice}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        if (definition.kind === "multiselect") {
          const selected = Array.isArray(value) ? value : [];

          return (
            <fieldset
              key={definition.key}
              disabled={disabled}
              className="space-y-3 rounded-xl border border-border p-4 md:col-span-2"
            >
              <legend className="px-2 text-sm font-semibold text-ink">{label}</legend>

              <div className="flex flex-wrap gap-3">
                {definition.choices.map((choice) => {
                  const checked = selected.includes(choice);

                  return (
                    <label
                      key={choice}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm text-ink"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled || (!checked && selected.length >= 50)}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...selected, choice]
                            : selected.filter((item) => item !== choice);

                          changeValue(definition.key, next.length ? next : undefined);
                        }}
                        className="size-4 accent-brand"
                      />

                      {choice}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        }

        if (definition.kind === "number") {
          return (
            <div key={definition.key} className="space-y-2">
              <label htmlFor={id} className="block text-sm font-semibold text-ink">
                {label}
              </label>

              <input
                id={id}
                type="number"
                step="any"
                disabled={disabled}
                value={typeof value === "number" ? String(value) : ""}
                onChange={(event) => {
                  const raw = event.target.value;

                  if (raw === "") {
                    changeValue(definition.key, undefined);
                    return;
                  }

                  const numberValue = Number(raw);

                  if (Number.isFinite(numberValue)) {
                    changeValue(definition.key, numberValue);
                  }
                }}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              />
            </div>
          );
        }

        return (
          <div key={definition.key} className="space-y-2">
            <label htmlFor={id} className="block text-sm font-semibold text-ink">
              {label}
            </label>

            <input
              id={id}
              type="text"
              maxLength={2000}
              disabled={disabled}
              value={typeof value === "string" ? value : ""}
              onChange={(event) => changeValue(definition.key, event.target.value || undefined)}
              className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
            />
          </div>
        );
      })}
    </div>
  );
}

type Props = {
  variants: ProductVariantFormRow[];
  definitions: ProductAttributeDefinition[];
  published: boolean;
  disabled?: boolean;
  editing?: boolean;
  currentPrices?: Record<string, string>;
  onChange: (variants: ProductVariantFormRow[]) => void;
};

export function ProductVariantsField({
  variants,
  definitions,
  published,
  disabled = false,
  editing = false,
  currentPrices = {},
  onChange,
}: Props) {
  const variantDefinitions = definitions.filter((item) => item.active && item.is_variant);

  function patchVariant(clientKey: string, changes: Partial<ProductVariantFormRow>) {
    onChange(
      variants.map((variant) =>
        variant.clientKey === clientKey
          ? {
              ...variant,
              ...changes,
            }
          : variant,
      ),
    );
  }

  function addVariant() {
    if (disabled || variants.length >= 64) {
      return;
    }

    onChange([...variants, createEmptyVariant(crypto.randomUUID())]);
  }

  function removeVariant(clientKey: string) {
    if (disabled || variants.length <= 1) {
      return;
    }

    const removed = variants.find((variant) => variant.clientKey === clientKey);

    if (
      editing &&
      removed?.id &&
      !window.confirm(
        "این تنوع پس از ذخیره غیرفعال می‌شود. موجودی و تاریخچه آن حذف نمی‌شوند. ادامه می‌دهید؟",
      )
    ) {
      return;
    }

    onChange(variants.filter((variant) => variant.clientKey !== clientKey));
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">تنوع‌های محصول</h2>

          <p className="mt-2 text-sm leading-7 text-muted">
            برای هر تنوع SKU و قیمت مستقل تعیین کنید. تنوع موجود با شناسه واقعی خودش ویرایش می‌شود.
          </p>
        </div>

        <button
          type="button"
          disabled={disabled || variants.length >= 64}
          onClick={addVariant}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-ink disabled:opacity-50"
        >
          <Plus size={18} aria-hidden="true" />
          افزودن تنوع
        </button>
      </div>

      {variantDefinitions.length === 0 && variants.length > 1 && (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          بدون ویژگی تنوع، چند تنوع فعال با گزینه‌های یکسان قابل ذخیره نیستند.
        </p>
      )}

      <div className="space-y-5">
        {variants.map((variant, index) => (
          <article
            key={variant.clientKey}
            className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <h3 className="font-bold text-ink">تنوع {index + 1}</h3>

              <button
                type="button"
                disabled={disabled || variants.length <= 1}
                onClick={() => removeVariant(variant.clientKey)}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm text-red-700 disabled:opacity-40"
              >
                <Trash2 size={17} />
                {editing && variant.id ? "کنار گذاشتن تنوع" : "حذف تنوع"}
              </button>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor={`sku-${variant.clientKey}`}
                  className="text-sm font-semibold text-ink"
                >
                  SKU *
                </label>

                <input
                  id={`sku-${variant.clientKey}`}
                  type="text"
                  dir="ltr"
                  maxLength={64}
                  disabled={disabled}
                  value={variant.sku}
                  onChange={(event) =>
                    patchVariant(variant.clientKey, {
                      sku: event.target.value,
                    })
                  }
                  className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-left text-sm text-ink"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`price-${variant.clientKey}`}
                  className="text-sm font-semibold text-ink"
                >
                  قیمت پایه (تومان) *
                </label>

                <input
                  id={`price-${variant.clientKey}`}
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  disabled={disabled}
                  value={variant.price_toman}
                  onChange={(event) =>
                    patchVariant(variant.clientKey, {
                      price_toman: event.target.value,
                    })
                  }
                  className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-left text-sm text-ink"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`threshold-${variant.clientKey}`}
                  className="text-sm font-semibold text-ink"
                >
                  آستانه هشدار کمبود موجودی
                </label>

                <input
                  id={`threshold-${variant.clientKey}`}
                  type="text"
                  inputMode="numeric"
                  disabled={disabled}
                  value={variant.low_stock_threshold}
                  onChange={(event) =>
                    patchVariant(variant.clientKey, {
                      low_stock_threshold: event.target.value,
                    })
                  }
                  className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
                />
              </div>

              <div className="flex items-center">
                <label className="inline-flex min-h-12 items-center gap-3 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={variant.active}
                    disabled={disabled}
                    onChange={(event) =>
                      patchVariant(variant.clientKey, {
                        active: event.target.checked,
                      })
                    }
                    className="size-5 accent-brand"
                  />
                  تنوع فعال
                </label>
              </div>
            </div>

            {variantDefinitions.length > 0 && (
              <div className="mt-5 space-y-4 border-t border-border pt-5">
                <h4 className="text-sm font-bold text-ink">ویژگی‌های تنوع</h4>

                <ProductAttributeFields
                  definitions={variantDefinitions}
                  values={variant.options}
                  disabled={disabled}
                  published={published && variant.active}
                  prefix={`variant-${variant.clientKey}`}
                  onChange={(options) => patchVariant(variant.clientKey, { options })}
                />
              </div>
            )}

            {variant.id && currentPrices[variant.id] && (
              <p className="mt-4 rounded-xl bg-canvas p-3 text-xs leading-6 text-muted">
                قیمت مؤثر فعلی سرور:{" "}
                {new Intl.NumberFormat("fa-IR").format(BigInt(currentPrices[variant.id]))} تومان
              </p>
            )}

            <ProductDiscountFields
              value={variant}
              idPrefix={`variant-${variant.clientKey}`}
              disabled={disabled}
              onChange={(changes) => patchVariant(variant.clientKey, changes)}
            />

            <div className="mt-5 border-t border-border pt-5">
              <ProductImagesField
                title={`تصاویر تنوع ${index + 1}`}
                images={variant.images}
                disabled={disabled}
                onChange={(images) => patchVariant(variant.clientKey, { images })}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
