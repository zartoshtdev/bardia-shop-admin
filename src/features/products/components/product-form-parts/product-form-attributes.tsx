"use client";

import type { ProductFormValues, ProductAttributeDefinition } from "../../shared/lib/product-form-mapper";
import type { Dispatch, SetStateAction } from "react";
import type { AttributesState } from "../../types/product-form-types";
import { ProductAttributeFields } from "../product-variants-field";

type Props = {
form: ProductFormValues;
  attributesState: AttributesState;
  attributesError: string | null;
  setAttributesReload: Dispatch<SetStateAction<number>>;
  productDefinitions: ProductAttributeDefinition[];
  locked: boolean;
  updateForm: (changes: Partial<ProductFormValues>) => void;
};

export function ProductFormAttributes({
  form, attributesState, attributesError, setAttributesReload, productDefinitions, locked, updateForm
}: Props) {
  return (
    <>
          {/* Effective category attributes are supplied by the existing schema. */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-bold text-ink">
              ویژگی‌های محصول
            </h2>

            <div className="mt-5">
              {!form.category_id ? (
                <p className="text-sm text-muted">
                  ابتدا دسته‌بندی را انتخاب کنید.
                </p>
              ) : attributesState ===
                "loading" ? (
                <p
                  role="status"
                  className="text-sm text-muted"
                >
                  در حال دریافت ویژگی‌ها...
                </p>
              ) : attributesState ===
                "error" ? (
                <div className="space-y-3">
                  <p
                    role="alert"
                    className="text-sm text-red-700"
                  >
                    {attributesError}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      setAttributesReload(
                        (value) =>
                          value + 1,
                      )
                    }
                    className="min-h-10 rounded-xl border border-border px-4"
                  >
                    تلاش مجدد
                  </button>
                </div>
              ) : (
                <ProductAttributeFields
                  definitions={
                    productDefinitions
                  }
                  values={
                    form.attributes
                  }
                  published={
                    form.status ===
                    "published"
                  }
                  disabled={locked}
                  prefix="product-attribute"
                  onChange={(attributes) =>
                    updateForm({
                      attributes,
                    })
                  }
                />
              )}
            </div>
          </section>
    </>
  );
}
