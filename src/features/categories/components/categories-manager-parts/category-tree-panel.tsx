"use client";

import type {
  Dispatch,
  SetStateAction,
} from "react";

import Link from "next/link";

import {
  ChevronDown,
  ChevronLeft,
  FolderTree,
  Package,
  Plus,
  Search,
} from "lucide-react";

import type {
  Category,
} from "../../schemas/category-schema";

import type {
  flattenCategoryTree,
} from "../../shared/lib/category-tree";

import type {
  CategoryDialogMode,
} from "../category-dialog";

type Props = {
  categories: Category[];
  query: string;

  setQuery: Dispatch<
    SetStateAction<string>
  >;

  rows: ReturnType<
    typeof flattenCategoryTree
  >;

  selectedId: string | null;

  effectiveExpandedIds: Set<string>;

  canMutate: boolean;

  toggleExpanded: (
    id: string,
  ) => void;

  setSelectedId: Dispatch<
    SetStateAction<string | null>
  >;

  openDialog: (
    mode: CategoryDialogMode,
  ) => void;
};

export function CategoryTreePanel({
  categories,
  query,
  setQuery,
  rows,
  selectedId,
  effectiveExpandedIds,
  canMutate,
  toggleExpanded,
  setSelectedId,
  openDialog,
}: Props) {
  return (
    <>
          {/* Hierarchy, local search and per-category actions. */}
          <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="space-y-4 border-b border-border p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <FolderTree
                    size={20}
                    className="text-brand"
                    aria-hidden="true"
                  />

                  <h2 className="font-bold text-ink">
                    درخت دسته‌بندی‌ها
                  </h2>
                </div>

                <span className="rounded-lg bg-canvas px-3 py-1 text-xs text-muted">
                  {categories.length.toLocaleString(
                    "fa-IR",
                  )}{" "}
                  دسته
                </span>
              </div>

              <div className="relative">
                <Search
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 my-auto text-muted"
                />

                <input
                  type="search"
                  value={query}
                  onChange={(event) =>
                    setQuery(event.target.value)
                  }
                  placeholder="جست‌وجوی دسته‌بندی..."
                  aria-label="جست‌وجوی دسته‌بندی"
                  className="h-11 w-full rounded-xl border border-border bg-canvas pr-10 pl-4 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>
            </div>

            {categories.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <FolderTree
                  size={34}
                  aria-hidden="true"
                  className="mx-auto mb-4 text-muted"
                />

                <p className="text-sm text-muted">
                  هنوز دسته‌بندی‌ای ثبت نشده است.
                </p>
              </div>
            ) : rows.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-muted">
                دسته‌بندی مطابق جست‌وجوی شما
                پیدا نشد.
              </div>
            ) : (
              <div className="max-h-[650px] overflow-auto p-3">
                <div
                  role="list"
                  aria-label="فهرست دسته‌بندی‌ها"
                  className="space-y-1"
                >
                  {/* Each row can be selected, expanded or opened in the products list. */}
                  {rows.map((row) => {
                    const category = row.category;

                    const selected =
                      category.id === selectedId;

                    const expanded =
                      effectiveExpandedIds.has(
                        category.id,
                      );

                    return (
                      <div
                        role="listitem"
                        key={category.id}
                        className={[
                          "flex min-w-0 items-center gap-1 rounded-xl px-2 py-1",
                          selected
                            ? "bg-brand/10"
                            : "hover:bg-canvas",
                        ].join(" ")}
                        style={{
                          paddingInlineStart: `${
                            10 +
                            Math.min(
                              row.depth,
                              20,
                            ) *
                              18
                          }px`,
                        }}
                      >
                        {row.hasChildren ? (
                          <button
                            type="button"
                            onClick={() =>
                              toggleExpanded(
                                category.id,
                              )
                            }
                            aria-expanded={expanded}
                            aria-label={
                              expanded
                                ? `بستن زیرشاخه‌های ${category.name}`
                                : `نمایش زیرشاخه‌های ${category.name}`
                            }
                            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-ink"
                          >
                            {expanded ? (
                              <ChevronDown
                                size={17}
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronLeft
                                size={17}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="size-9 shrink-0"
                          />
                        )}

                        <button
                          type="button"
                          aria-pressed={selected}
                          title={category.name}
                          onClick={() =>
                            setSelectedId(
                              category.id,
                            )
                          }
                          className={[
                            "min-w-0 flex-1 truncate rounded-lg px-2 py-2 text-right text-sm",
                            selected
                              ? "font-bold text-brand"
                              : "text-ink",
                          ].join(" ")}
                        >
                          {category.name}
                        </button>

                        {/* View products of this category (and its descendants). */}
                        <Link
                          href={`/products?category_id=${encodeURIComponent(category.id)}`}
                          title={`مشاهده محصولات ${category.name}`}
                          aria-label={`مشاهده محصولات ${category.name}`}
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
                        >
                          <Package
                            size={17}
                            aria-hidden="true"
                          />
                        </Link>

                        <button
                          type="button"
                          title={`افزودن زیرشاخه به ${category.name}`}
                          aria-label={`افزودن زیرشاخه به ${category.name}`}
                          disabled={!canMutate}
                          onClick={() =>
                            openDialog({
                              kind: "create",
                              parentId: category.id,
                            })
                          }
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-brand disabled:opacity-40"
                        >
                          <Plus
                            size={17}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
    </>
  );
}
