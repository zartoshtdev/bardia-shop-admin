"use client";

import type {
  ProductFormValues,
} from "../../shared/lib/product-form-mapper";
import { ProductImagesField } from "../product-images-field";

type Props = {
form: ProductFormValues;
  locked: boolean;
  updateForm: (changes: Partial<ProductFormValues>) => void;
};

export function ProductFormGallery({
  form, locked, updateForm
}: Props) {
  return (
    <>
          {/* Gallery: preview, remove and choose primary; upload occurs on submit. */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <ProductImagesField
              title="تصاویر اصلی محصول"
              images={
                form.images
              }
              disabled={locked}
              onChange={(images) =>
                updateForm({
                  images,
                })
              }
            />
          </section>
    </>
  );
}
