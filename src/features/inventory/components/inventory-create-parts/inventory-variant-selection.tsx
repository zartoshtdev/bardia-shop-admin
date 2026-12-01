"use client";

import type { Dispatch, SetStateAction } from "react";

import type { ProductDetail } from "@/features/products/schemas/product-schema";

import { describeOptions } from "../../lib/inventory-create-variant-options";

type Props = {
  product: ProductDetail | null;
  variantId: string;
  locked: boolean;
  setVariantId: Dispatch<SetStateAction<string>>;
};

export function InventoryVariantSelection({ product, variantId, locked, setVariantId }: Props) {
  return (
    <>
      {/*
       * ========================================
       * 19. VARIANT SELECTION
       * ========================================
       */}

      {product && (
        <section className="space-y-3 rounded-xl border border-border p-4">
          <h3 className="text-sm font-bold text-ink">۲. انتخاب تنوع واقعی «{product.name}»</h3>

          <fieldset
            disabled={locked}

            className="space-y-2"
          >
            <legend className="mb-2 text-xs leading-6 text-muted">
              شناسه تنوع از جزئیات کامل محصول دریافت شده است.
            </legend>

            {!product.variants.some((variant) => variant.active) && (
              <p className="text-sm text-muted">این محصول هیچ تنوعی ندارد.</p>
            )}

            {product.variants
              .filter((variant) => variant.active)
              .map((variant) => (
                <label
                  key={variant.id}

                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 hover:bg-canvas"
                >
                  <input
                    type="radio"

                    name="create-inventory-variant"

                    className="mt-1 size-4 accent-brand"

                    checked={variantId === variant.id}

                    onChange={() => setVariantId(variant.id)}
                  />

                  <span className="min-w-0 space-y-1 text-sm text-ink">
                    <span
                      dir="ltr"

                      className="block break-all font-semibold"
                    >
                      {variant.sku}
                    </span>

                    <span className="block break-words text-xs text-muted">
                      {describeOptions(variant.options)}
                    </span>

                    <span className="block text-xs text-muted">{"تنوع فعال"}</span>
                  </span>
                </label>
              ))}
          </fieldset>
        </section>
      )}
    </>
  );
}
