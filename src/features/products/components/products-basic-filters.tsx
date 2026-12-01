"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import {
  Check,
  ChevronDown,
  Search,
  X,
} from "lucide-react";

import type {
  ProductListFilters,
} from "../shared/lib/product-query";

import type {
  NamedOption,
} from "../hooks/use-products-catalog";

type Props = {
  filters: ProductListFilters;

  draftQuery: string;

  onDraftQueryChange: (
    value: string,
  ) => void;

  categories: NamedOption[];

  brands: NamedOption[];

  onChange: (
    changes: Partial<ProductListFilters>,
  ) => void;

  onClear: () => void;

  hasActiveFilters: boolean;
};

type CategoryChoice = {
  id: string;
  name: string;
};

const fieldClass =
  "h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand";

const allCategoriesChoice: CategoryChoice = {
  id: "",
  name: "همه دسته‌بندی‌ها",
};

/*
 * ================================================
 * NORMALIZE PERSIAN SEARCH
 * ================================================
 */

function normalizeSearch(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/\u200c/g, " ")
    .replace(/[۰-۹]/g, (digit) =>
      String(digit.charCodeAt(0) - 0x06f0),
    )
    .replace(/[٠-٩]/g, (digit) =>
      String(digit.charCodeAt(0) - 0x0660),
    )
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("fa-IR");
}

/*
 * ================================================
 * PRODUCTS BASIC FILTERS
 * ================================================
 */

export function ProductsBasicFilters({
  filters,
  draftQuery,
  onDraftQueryChange,
  categories,
  brands,
  onChange,
  onClear,
  hasActiveFilters,
}: Props) {
  /*
   * ================================================
   * SEARCH STATES
   * ================================================
   */

  const [brandSearch, setBrandSearch] =
    useState("");

  const [categorySearch, setCategorySearch] =
    useState("");

  const [categoryOpen, setCategoryOpen] =
    useState(false);

  const [
    activeCategoryIndex,
    setActiveCategoryIndex,
  ] = useState(0);

  const categoryContainerRef =
    useRef<HTMLDivElement>(null);

  const categoryListId = useId();

  /*
   * ================================================
   * SELECTED CATEGORY
   * ================================================
   */

  const selectedCategory = categories.find(
    (item) =>
      item.id === filters.category_id,
  );

  const selectedCategoryLabel =
    filters.category_id === ""
      ? ""
      : selectedCategory?.name ??
        "دسته انتخاب‌شده";

  /*
   * ================================================
   * FILTER CATEGORY OPTIONS
   * ================================================
   */

  const categoryChoices = useMemo(() => {
    const query =
      normalizeSearch(categorySearch);

    const matches = query
      ? categories.filter((category) =>
          normalizeSearch(
            category.name,
          ).includes(query),
        )
      : categories;

    if (query) {
      return matches;
    }

    return [
      allCategoriesChoice,
      ...matches,
    ];
  }, [
    categories,
    categorySearch,
  ]);

  /*
   * ================================================
   * BRAND FILTERS
   * ================================================
   */

  const selectedBrands =
    filters.brand_id
      .split(",")
      .filter(Boolean);

  const visibleBrands = brands.filter(
    (brand) =>
      normalizeSearch(
        brand.name,
      ).includes(
        normalizeSearch(
          brandSearch,
        ),
      ),
  );

  /*
   * ================================================
   * CATEGORY MENU HELPERS
   * ================================================
   */

  function closeCategoryMenu() {
    setCategoryOpen(false);

    setCategorySearch("");

    setActiveCategoryIndex(0);
  }

  function openCategoryMenu() {
    const selectedIndex =
      categories.findIndex(
        (category) =>
          category.id ===
          filters.category_id,
      );

    setCategorySearch("");

    setActiveCategoryIndex(
      selectedIndex >= 0
        ? selectedIndex + 1
        : 0,
    );

    setCategoryOpen(true);
  }

  function selectCategory(id: string) {
    onChange({
      category_id: id,
    });

    closeCategoryMenu();
  }

  /*
   * ================================================
   * KEYBOARD NAVIGATION
   * ================================================
   */

  function handleCategoryKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (
      event.key === "Escape" &&
      categoryOpen
    ) {
      event.preventDefault();

      closeCategoryMenu();

      return;
    }

    if (
      event.key === "ArrowDown" ||
      event.key === "ArrowUp"
    ) {
      event.preventDefault();

      if (!categoryOpen) {
        openCategoryMenu();

        return;
      }

      if (
        categoryChoices.length === 0
      ) {
        return;
      }

      setActiveCategoryIndex(
        (previous) => {
          if (
            event.key === "ArrowDown"
          ) {
            return Math.min(
              previous + 1,
              categoryChoices.length - 1,
            );
          }

          return Math.max(
            previous - 1,
            0,
          );
        },
      );

      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();

      if (!categoryOpen) {
        openCategoryMenu();

        return;
      }

      const choice =
        categoryChoices[
          activeCategoryIndex
        ];

      if (choice) {
        selectCategory(
          choice.id,
        );
      }
    }
  }

  /*
   * ================================================
   * CLOSE CATEGORY MENU ON OUTSIDE CLICK
   * ================================================
   */

  useEffect(() => {
    if (!categoryOpen) {
      return;
    }

    function handleOutsidePointer(
      event: PointerEvent,
    ) {
      if (
        !categoryContainerRef.current?.contains(
          event.target as Node,
        )
      ) {
        setCategoryOpen(false);

        setCategorySearch("");

        setActiveCategoryIndex(0);
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsidePointer,
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsidePointer,
      );
    };
  }, [categoryOpen]);

  /*
   * ================================================
   * TOGGLE BRAND
   * ================================================
   */

  function toggleBrand(
    id: string,
    checked: boolean,
  ) {
    const next = checked
      ? [
          ...new Set([
            ...selectedBrands,
            id,
          ]),
        ]
      : selectedBrands.filter(
          (item) =>
            item !== id,
        );

    onChange({
      brand_id: next.join(","),
    });
  }

  /*
   * ================================================
   * RENDER
   * ================================================
   */

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      {/* PRODUCT SEARCH */}

      <div className="space-y-2">
        <label
          htmlFor="products-search"
          className="block text-sm font-semibold text-ink"
        >
          جست‌وجوی نام محصول یا SKU
        </label>

        <div className="relative">
          <Search
            size={19}
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            id="products-search"
            type="search"
            maxLength={200}
            value={draftQuery}
            onChange={(event) =>
              onDraftQueryChange(
                event.target.value,
              )
            }
            placeholder="نام محصول یا SKU..."
            className={`${fieldClass} py-3 pl-4 pr-11`}
          />
        </div>

        <p className="text-xs text-muted">
          جست‌وجو با کمی تأخیر انجام می‌شود.
        </p>
      </div>

      {/* BASIC FILTERS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* SEARCHABLE CATEGORY FILTER */}

        <div className="space-y-2">
          <label
            htmlFor="products-category"
            className="block text-sm font-semibold text-ink"
          >
            دسته‌بندی
          </label>

          <div
            ref={categoryContainerRef}
            className="relative"
            onBlur={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              ) {
                closeCategoryMenu();
              }
            }}
          >
            <div className="relative">
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
              />

              <input
                id="products-category"
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-haspopup="listbox"
                aria-expanded={categoryOpen}
                aria-controls={
                  categoryOpen
                    ? categoryListId
                    : undefined
                }
                aria-activedescendant={
                  categoryOpen &&
                  categoryChoices[
                    activeCategoryIndex
                  ]
                    ? `${categoryListId}-option-${activeCategoryIndex}`
                    : undefined
                }
                autoComplete="off"
                value={
                  categoryOpen
                    ? categorySearch
                    : selectedCategoryLabel
                }
                onFocus={
                  openCategoryMenu
                }
                onClick={() => {
                  if (!categoryOpen) {
                    openCategoryMenu();
                  }
                }}
                onChange={(event) => {
                  setCategorySearch(
                    event.target.value,
                  );

                  setActiveCategoryIndex(
                    0,
                  );

                  setCategoryOpen(
                    true,
                  );
                }}
                onKeyDown={
                  handleCategoryKeyDown
                }
                placeholder="جست‌وجو یا انتخاب دسته‌بندی..."
                className={`${fieldClass} pl-11 pr-10`}
              />

              {filters.category_id ? (
                <button
                  type="button"
                  aria-label="حذف فیلتر دسته‌بندی"
                  title="حذف فیلتر دسته‌بندی"
                  onClick={() =>
                    selectCategory("")
                  }
                  className="absolute left-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
                >
                  <X
                    size={17}
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
              )}
            </div>

            {/* CATEGORY DROPDOWN */}

            {categoryOpen && (
              <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
                <div className="border-b border-border px-3 py-2 text-xs text-muted">
                  {categorySearch.trim()
                    ? `${categoryChoices.length.toLocaleString(
                        "fa-IR",
                      )} نتیجه برای جست‌وجو`
                    : `${categories.length.toLocaleString(
                        "fa-IR",
                      )} دسته‌بندی موجود`}
                </div>

                <div
                  id={categoryListId}
                  role="listbox"
                  aria-label="انتخاب دسته‌بندی محصولات"
                  className="max-h-64 space-y-1 overflow-y-auto p-1.5"
                >
                  {categoryChoices.map(
                    (
                      category,
                      index,
                    ) => {
                      const isSelected =
                        filters.category_id ===
                        category.id;

                      const isActive =
                        activeCategoryIndex ===
                        index;

                      return (
                        <button
                          key={
                            category.id ||
                            "all-categories"
                          }
                          id={`${categoryListId}-option-${index}`}
                          type="button"
                          role="option"
                          tabIndex={-1}
                          aria-selected={
                            isSelected
                          }
                          onMouseEnter={() =>
                            setActiveCategoryIndex(
                              index,
                            )
                          }
                          onClick={() =>
                            selectCategory(
                              category.id,
                            )
                          }
                          className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-right text-sm transition-colors ${
                            isActive
                              ? "bg-canvas text-ink"
                              : "text-ink hover:bg-canvas"
                          } ${
                            isSelected
                              ? "font-semibold text-brand"
                              : ""
                          }`}
                        >
                          <span className="min-w-0 break-words">
                            {
                              category.name
                            }
                          </span>

                          {isSelected && (
                            <Check
                              size={17}
                              aria-hidden="true"
                              className="shrink-0 text-brand"
                            />
                          )}
                        </button>
                      );
                    },
                  )}

                  {categoryChoices.length ===
                    0 && (
                    <p
                      role="status"
                      className="px-3 py-5 text-center text-sm text-muted"
                    >
                      دسته‌بندی مطابق جست‌وجو
                      پیدا نشد.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {filters.category_id && (
            <p className="text-xs leading-6 text-muted">
              فیلتر فعال:{" "}
              {selectedCategoryLabel}
            </p>
          )}
        </div>

        {/* PRODUCT STATUS */}

        <div className="space-y-2">
          <label
            htmlFor="products-status"
            className="block text-sm font-semibold text-ink"
          >
            وضعیت محصول
          </label>

          <select
            id="products-status"
            className={fieldClass}
            value={filters.status}
            onChange={(event) =>
              onChange({
                status:
                  event.target
                    .value as ProductListFilters["status"],
              })
            }
          >
            <option value="">
              همه وضعیت‌ها
            </option>

            <option value="draft">
              پیش‌نویس
            </option>

            <option value="published">
              منتشرشده
            </option>

            <option value="archived">
              آرشیوشده
            </option>
          </select>
        </div>

        {/* STOCK STATUS */}

        <div className="space-y-2">
          <label
            htmlFor="products-stock"
            className="block text-sm font-semibold text-ink"
          >
            وضعیت موجودی تنوع
          </label>

          <select
            id="products-stock"
            className={fieldClass}
            value={filters.stock}
            onChange={(event) =>
              onChange({
                stock:
                  event.target
                    .value as ProductListFilters["stock"],
              })
            }
          >
            <option value="">
              همه موجودی‌ها
            </option>

            <option value="available">
              دارای تنوع موجود
            </option>

            <option value="out">
              دارای تنوع ناموجود
            </option>

            <option value="low">
              دارای تنوع کم‌موجودی
            </option>
          </select>
        </div>

        {/* SORT */}

        <div className="space-y-2">
          <label
            htmlFor="products-sort"
            className="block text-sm font-semibold text-ink"
          >
            مرتب‌سازی
          </label>

          <select
            id="products-sort"
            className={fieldClass}
            value={filters.sort}
            onChange={(event) =>
              onChange({
                sort:
                  event.target
                    .value as ProductListFilters["sort"],
              })
            }
          >
            <option value="newest">
              جدیدترین
            </option>

            <option value="oldest">
              قدیمی‌ترین
            </option>
          </select>
        </div>

        {/* PAGE SIZE */}

        <div className="space-y-2">
          <label
            htmlFor="products-limit"
            className="block text-sm font-semibold text-ink"
          >
            تعداد در هر صفحه
          </label>

          <select
            id="products-limit"
            className={fieldClass}
            value={filters.limit}
            onChange={(event) =>
              onChange({
                limit:
                  Number(
                    event.target.value,
                  ) as ProductListFilters["limit"],
              })
            }
          >
            <option value={10}>
              ۱۰
            </option>

            <option value={20}>
              ۲۰
            </option>

            <option value={50}>
              ۵۰
            </option>

            <option value={100}>
              ۱۰۰
            </option>
          </select>
        </div>
      </div>

      {/* MULTIPLE BRANDS */}

      <details className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer text-sm font-semibold text-ink">
          برندها (انتخاب چند برند) —{" "}
          {selectedBrands.length.toLocaleString(
            "fa-IR",
          )}{" "}
          انتخاب‌شده
        </summary>

        <div className="mt-4 space-y-3">
          <label
            htmlFor="brands-search"
            className="block text-xs text-muted"
          >
            جست‌وجو در برندها
          </label>

          <input
            id="brands-search"
            type="search"
            value={brandSearch}
            onChange={(event) =>
              setBrandSearch(
                event.target.value,
              )
            }
            placeholder="نام برند"
            className={fieldClass}
          />

          <div
            className="max-h-48 space-y-1 overflow-y-auto"
            role="group"
            aria-label="برندهای فیلتر"
          >
            {visibleBrands.map(
              (brand) => (
                <label
                  key={brand.id}
                  className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-ink hover:bg-canvas"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-brand"
                    checked={selectedBrands.includes(
                      brand.id,
                    )}
                    onChange={(event) =>
                      toggleBrand(
                        brand.id,
                        event.target.checked,
                      )
                    }
                  />

                  {brand.name}
                </label>
              ),
            )}

            {visibleBrands.length === 0 && (
              <p className="text-xs text-muted">
                برندی پیدا نشد.
              </p>
            )}
          </div>

          {selectedBrands.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  brand_id: "",
                })
              }
              className="min-h-10 rounded-xl border border-border px-4 text-xs text-ink"
            >
              پاک‌کردن برندهای انتخاب‌شده
            </button>
          )}
        </div>
      </details>

      {/* CLEAR ALL FILTERS */}

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClear}
          className="min-h-10 rounded-xl border border-border px-4 text-sm font-semibold text-ink hover:bg-canvas"
        >
          پاک‌کردن همه فیلترها
        </button>
      )}
    </section>
  );
}