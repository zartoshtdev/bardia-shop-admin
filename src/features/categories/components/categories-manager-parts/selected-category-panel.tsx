"use client";

import Link from "next/link";

import {
  FolderTree,
  Package,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import type {
  Category,
} from "../../schemas/category-schema";

import type {
  CategoryDialogMode,
} from "../category-dialog";

import {
  CategoryAttributesPanel,
} from "../category-attributes-panel";

type Props = {
  selectedCategory: Category | null;
  parentName: string;
  directChildrenCount: number;
  canMutate: boolean;
  categories: Category[];
  attributesRevision: number;

  openDialog: (
    mode: CategoryDialogMode,
  ) => void;
};

export function SelectedCategoryPanel({
  selectedCategory,
  parentName,
  directChildrenCount,
  canMutate,
  categories,
  attributesRevision,
  openDialog,
}: Props) {
  return (
    <>
          {/* ==================== 15. SELECTED CATEGORY DETAILS AND ACTIONS ==================== */}
          <div className="min-w-0 space-y-6">
            {selectedCategory ? (
              <>
                <section className="space-y-6 rounded-2xl border border-border bg-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-brand">
                        جزئیات دسته‌بندی
                      </p>

                      <h2 className="text-xl font-bold text-ink">
                        {selectedCategory.name}
                      </h2>

                      <p className="text-sm text-muted">
                        والد: {parentName}
                      </p>
                    </div>

                    <span className="rounded-xl bg-canvas px-3 py-2 text-xs text-muted">
                      {selectedCategory.parent_id ===
                      null
                        ? "دسته اصلی"
                        : "زیرشاخه"}
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-canvas p-4">
                      <p className="text-xs text-muted">
                        ترتیب نمایش
                      </p>

                      <p className="mt-2 text-lg font-bold text-ink">
                        {selectedCategory.position.toLocaleString(
                          "fa-IR",
                        )}
                      </p>
                    </div>

                    <div className="rounded-xl bg-canvas p-4">
                      <p className="text-xs text-muted">
                        زیرشاخه‌های مستقیم
                      </p>

                      <p className="mt-2 text-lg font-bold text-ink">
                        {directChildrenCount.toLocaleString(
                          "fa-IR",
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-sm text-muted">
                    <p>
                      تاریخ ایجاد:{" "}
                      {new Date(
                        selectedCategory.created_at,
                      ).toLocaleString("fa-IR")}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <span>شناسه:</span>

                      <code
                        dir="ltr"
                        className="max-w-full break-all rounded-lg bg-canvas px-2 py-1 text-xs text-ink"
                      >
                        {selectedCategory.id}
                      </code>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 border-t border-border pt-5">
                    <button
                      type="button"
                      disabled={!canMutate}
                      onClick={() =>
                        openDialog({
                          kind: "create",
                          parentId:
                            selectedCategory.id,
                        })
                      }
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      <Plus
                        size={17}
                        aria-hidden="true"
                      />
                      زیرشاخه جدید
                    </button>

                    <button
                      type="button"
                      disabled={!canMutate}
                      onClick={() =>
                        openDialog({
                          kind: "edit",
                          category:
                            selectedCategory,
                        })
                      }
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-ink hover:bg-canvas disabled:opacity-50"
                    >
                      <Pencil
                        size={17}
                        aria-hidden="true"
                      />
                      ویرایش
                    </button>

                    {/* Navigation only: category filter is handled by /products. */}
                    <Link
                      href={`/products?category_id=${encodeURIComponent(selectedCategory.id)}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      <Package
                        size={17}
                        aria-hidden="true"
                      />
                      مشاهده محصولات
                    </Link>

                    <button
                      type="button"
                      disabled={!canMutate}
                      onClick={() =>
                        openDialog({
                          kind: "delete",
                          category:
                            selectedCategory,
                        })
                      }
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2
                        size={17}
                        aria-hidden="true"
                      />
                      حذف
                    </button>
                  </div>
                </section>

                {/* ==================== 16. EFFECTIVE CATEGORY ATTRIBUTES ==================== */}
                <CategoryAttributesPanel
                  key={`${selectedCategory.id}:${attributesRevision}`}
                  categoryId={selectedCategory.id}
                  categories={categories}
                />
              </>
            ) : (
              <section className="rounded-2xl border border-border bg-surface px-6 py-12 text-center">
                <FolderTree
                  size={36}
                  aria-hidden="true"
                  className="mx-auto mb-4 text-muted"
                />

                <h2 className="font-bold text-ink">
                  دسته‌بندی انتخاب نشده است
                </h2>

                <p className="mt-2 text-sm leading-7 text-muted">
                  یک دسته را انتخاب کنید تا
                  جزئیات و ویژگی‌های آن نمایش
                  داده شود.
                </p>
              </section>
            )}
          </div>
    </>
  );
}
