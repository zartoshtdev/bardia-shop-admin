"use client";

import type { ProductFormValues, ProductAttributeDefinition } from "../../shared/lib/product-form-mapper";
import type { ProductDetail } from "../../schemas/product-schema";
import type { AttributesState } from "../../types/product-form-types";
import { ProductVariantsField } from "../product-variants-field";

type Props = {
form: ProductFormValues;
  attributeDefinitions: ProductAttributeDefinition[];
  attributesState: AttributesState;
  locked: boolean;
  isEditing: boolean;
  currentDetail: ProductDetail | null;
  excludedVariants: ProductDetail["variants"];
  restoreVariant: (variantId: string) => void;
  updateForm: (changes: Partial<ProductFormValues>) => void;
};

export function ProductFormVariantSections({
  form, attributeDefinitions, attributesState, locked, isEditing, currentDetail, excludedVariants, restoreVariant, updateForm
}: Props) {
  return (
    <>
          {/* Variant editor remains a separate component; no business logic is moved. */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <ProductVariantsField
              variants={
                form.variants
              }
              definitions={
                attributeDefinitions
              }
              published={
                form.status ===
                "published"
              }
              disabled={
                locked ||
                attributesState !==
                  "ready"
              }
              editing={isEditing}
              currentPrices={
                Object.fromEntries(
                  currentDetail?.variants.map(
                    (variant) => [
                      variant.id,
                      variant.current_price_toman,
                    ],
                  ) ?? [],
                )
              }
              onChange={(variants) =>
                updateForm({
                  variants,
                })
              }
            />
          </section>

          {/* Historical variants are restored only via an explicit user action. */}
          {isEditing &&
            excludedVariants.length > 0 && (
              <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
                <h2 className="font-bold text-ink">
                  تنوع‌های غیرفعال یا کنارگذاشته‌شده
                </h2>

                <p className="text-xs leading-7 text-muted">
                  تنوع‌های تاریخی به‌صورت خودکار
                  وارد همه درخواست‌های PUT نمی‌شوند.
                  برای فعال‌سازی مجدد، آن‌ها را
                  به فرم برگردانید.
                </p>

                <div className="space-y-3">
                  {excludedVariants.map(
                    (variant) => (
                      <div
                        key={variant.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            {variant.sku}
                          </p>

                          <p className="mt-1 text-xs text-muted">
                            {variant.active
                              ? "برای غیرفعال‌سازی کنار گذاشته شده"
                              : "تنوع غیرفعال"}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            restoreVariant(
                              variant.id,
                            )
                          }
                          className="min-h-10 rounded-xl border border-border px-4 text-sm text-ink disabled:opacity-50"
                        >
                          بازگرداندن به فرم
                        </button>
                      </div>
                    ),
                  )}
                </div>
              </section>
            )}
    </>
  );
}
