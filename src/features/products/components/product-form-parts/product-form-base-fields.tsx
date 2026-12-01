"use client";

import type {
  ProductFormValues,
} from "../../shared/lib/product-form-mapper";
import { ProductSearchableSelect } from "../product-searchable-select";

type Props = {
form: ProductFormValues;
  leafCategories: { id: string; label: string }[];
  brandSelectOptions: { id: string; label: string }[];
  locked: boolean;
  isEditing: boolean;
  updateForm: (changes: Partial<ProductFormValues>) => void;
  changeCategory: (id: string) => void;
};

export function ProductFormBaseFields({
  form, leafCategories, brandSelectOptions, locked, isEditing, updateForm, changeCategory
}: Props) {
  return (
    <>
          {/* Base fields: name, description, searchable category and brand, status. */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-bold text-ink">
              اطلاعات پایه
            </h2>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <label
                  htmlFor="product-name"
                  className="block text-sm font-semibold text-ink"
                >
                  نام محصول *
                </label>

                <input
                  id="product-name"
                  type="text"
                  maxLength={200}
                  value={form.name}
                  onChange={(event) =>
                    updateForm({
                      name:
                        event.target.value,
                    })
                  }
                  className="h-12 w-full rounded-xl border border-border bg-surface px-4 text-sm text-ink"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label
                  htmlFor="product-description"
                  className="block text-sm font-semibold text-ink"
                >
                  توضیحات
                </label>

                <textarea
                  id="product-description"
                  rows={5}
                  maxLength={10000}
                  value={
                    form.description
                  }
                  onChange={(event) =>
                    updateForm({
                      description:
                        event.target.value,
                    })
                  }
                  className="w-full resize-y rounded-xl border border-border bg-surface p-4 text-sm leading-7 text-ink"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="product-category"
                  className="block text-sm font-semibold text-ink"
                >
                  دسته‌بندی *
                </label>

                {/* Search and selection are isolated; category data stays in the parent form. */}
                <ProductSearchableSelect
                  id="product-category"
                  value={form.category_id}
                  options={leafCategories}
                  emptyLabel="انتخاب دسته‌بندی"
                  placeholder="جست‌وجوی دسته‌بندی..."
                  disabled={locked}
                  onChange={changeCategory}
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="product-brand"
                  className="block text-sm font-semibold text-ink"
                >
                  برند
                </label>

                <ProductSearchableSelect
                  id="product-brand"
                  value={form.brand_id ?? ""}
                  options={brandSelectOptions}
                  emptyLabel="بدون برند"
                  placeholder="جست‌وجوی برند..."
                  disabled={locked}
                  onChange={(brandId) =>
                    updateForm({ brand_id: brandId || null })
                  }
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="product-status"
                  className="block text-sm font-semibold text-ink"
                >
                  وضعیت محصول
                </label>

                <select
                  id="product-status"
                  value={form.status}
                  onChange={(event) =>
                    updateForm({
                      status:
                        event.target
                          .value as ProductFormValues["status"],
                    })
                  }
                  className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
                >
                  <option value="draft">
                    پیش‌نویس
                  </option>

                  <option value="published">
                    منتشرشده
                  </option>

                  {isEditing && (
                    <option value="archived">
                      آرشیوشده
                    </option>
                  )}
                </select>
              </div>
            </div>
          </section>
    </>
  );
}
