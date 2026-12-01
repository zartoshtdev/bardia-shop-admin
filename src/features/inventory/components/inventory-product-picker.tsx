"use client";

/*
 * ==================================================
 * 01. IMPORTS
 * ==================================================
 */

import { useEffect, useRef, useState, type FormEvent } from "react";

import { Search } from "lucide-react";

import { ApiError } from "@/shared/lib/api/api-error";

import { getProduct, getProducts } from "@/features/products/api/products-api";

import type {
  ProductDetail,
  ProductListResponse,
} from "@/features/products/schemas/product-schema";

import { readProductListFilters } from "@/features/products/shared/lib/product-query";

import type { InventoryPickerMemory } from "../lib/inventory-create-memory";

/*
 * ==================================================
 * 02. PROPS
 * ==================================================
 */

type Props = {
  disabled: boolean;

  onSelectionStart: () => void;

  onSelect: (product: ProductDetail) => void;

  initialSearch?: InventoryPickerMemory;

  onSearchChange?: (value: InventoryPickerMemory) => void;
};

/*
 * ==================================================
 * 03. ERROR HANDLING
 * ==================================================
 */

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "ارتباط با سرور برقرار نشد؛ دوباره تلاش کنید.";
}

/*
 * ==================================================
 * 04. PRODUCT PICKER
 * ==================================================
 *
 * Search products by name or SKU.
 *
 * Product list results are NOT used as
 * a replacement for full product details.
 *
 * After selection, GET product detail
 * is called to obtain all real variants.
 */

export function InventoryProductPicker({
  disabled,
  onSelectionStart,
  onSelect,
  initialSearch,
  onSearchChange,
}: Props) {
  const [draft, setDraft] = useState(initialSearch?.draft ?? "");

  const [page, setPage] = useState(initialSearch?.page ?? 1);

  const [submitted, setSubmitted] = useState(initialSearch?.submitted ?? "");

  const [result, setResult] = useState<ProductListResponse | null>(null);

  const [searching, setSearching] = useState(false);

  const [selecting, setSelecting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  /*
   * ================================================
   * 05. REQUEST CONTROL
   * ================================================
   *
   * Prevent outdated search or product detail
   * responses from replacing newer data.
   */

  const searchController = useRef<AbortController | null>(null);

  const detailController = useRef<AbortController | null>(null);

  const searchId = useRef(0);

  const detailId = useRef(0);

  /*
   * ================================================
   * 06. CLEANUP
   * ================================================
   */

  useEffect(() => {
    return () => {
      searchController.current?.abort();
      detailController.current?.abort();
    };
  }, []);

  // Restore server-backed search results without
  // clearing the product restored by the parent.
  useEffect(() => {
    if (initialSearch?.submitted !== null && initialSearch?.submitted !== undefined) {
      void searchProducts(initialSearch.submitted, initialSearch.page, false);
    }

    // Run only on mount after parent hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /*
   * ================================================
   * 07. SEARCH PRODUCTS
   * ================================================
   */

  async function searchProducts(term: string, nextPage: number, clearSelection = true) {
    if (disabled) {
      return;
    }

    searchController.current?.abort();

    detailController.current?.abort();

    detailId.current += 1;

    if (clearSelection) {
      onSelectionStart();
    }

    const controller = new AbortController();

    searchController.current = controller;

    const requestId = ++searchId.current;

    setSubmitted(term);

    setPage(nextPage);

    onSearchChange?.({
      draft,
      submitted: term,
      page: nextPage,
    });

    setResult(null);

    setError(null);

    setSearching(true);

    setSelecting(false);

    try {
      /*
       * Reuse the existing product module
       * defaults and query builder.
       */

      const defaults = readProductListFilters(new URLSearchParams());

      const products = await getProducts(
        {
          ...defaults,

          q: term,

          page: nextPage,

          limit: 20,

          sort: "newest",
        },
        controller.signal,
      );

      if (controller.signal.aborted || requestId !== searchId.current) {
        return;
      }

      setResult(products);
    } catch (requestError) {
      if (controller.signal.aborted || requestId !== searchId.current) {
        return;
      }

      setError(getErrorMessage(requestError));
    } finally {
      if (requestId === searchId.current) {
        setSearching(false);
      }
    }
  }

  /*
   * ================================================
   * 08. SELECT PRODUCT
   * ================================================
   *
   * Retrieve complete product details.
   *
   * The detail response contains all variants,
   * including inactive variants.
   */

  async function selectProduct(productId: string) {
    if (disabled || selecting) {
      return;
    }

    detailController.current?.abort();

    onSelectionStart();

    const controller = new AbortController();

    detailController.current = controller;

    const requestId = ++detailId.current;

    setSelecting(true);

    setError(null);

    try {
      const product = await getProduct(productId, controller.signal);

      if (controller.signal.aborted || requestId !== detailId.current) {
        return;
      }

      onSelect(product);
    } catch (requestError) {
      if (controller.signal.aborted || requestId !== detailId.current) {
        return;
      }

      setError(getErrorMessage(requestError));
    } finally {
      if (requestId === detailId.current) {
        setSelecting(false);
      }
    }
  }

  /*
   * ================================================
   * 09. SEARCH SUBMISSION
   * ================================================
   */

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    void searchProducts(draft.trim().slice(0, 200), 1);
  }

  /*
   * ================================================
   * 10. RENDER
   * ================================================
   */

  return (
    <section className="space-y-4 rounded-xl border border-border p-4">
      <h3 className="text-sm font-bold text-ink">۱. انتخاب محصول</h3>

      <form onSubmit={submitSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1 space-y-2 text-sm text-ink">
          <span className="block font-medium">جست‌وجوی نام محصول یا SKU</span>

          <input
            type="search"
            value={draft}
            maxLength={200}
            onChange={(event) => {
              const value = event.target.value;

              setDraft(value);

              onSearchChange?.({
                draft: value,
                submitted: initialSearch?.submitted ?? (submitted || null),
                page,
              });
            }}
            disabled={disabled || searching || selecting}
            placeholder="نام محصول یا SKU؛ خالی برای نمایش محصولات"
            className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 outline-none focus-visible:border-brand"
          />
        </label>

        <button
          type="submit"
          disabled={disabled || searching || selecting}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-medium text-white disabled:opacity-50"
        >
          <Search size={18} aria-hidden="true" />
          جست‌وجو
        </button>
      </form>

      {/*
       * ============================================
       * 11. LOADING AND ERRORS
       * ============================================
       */}

      {(searching || selecting) && (
        <p role="status" className="text-sm text-muted">
          {selecting ? "در حال دریافت تنوع‌های واقعی محصول..." : "در حال جست‌وجو..."}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {/*
       * ============================================
       * 12. SEARCH RESULTS
       * ============================================
       */}

      {result && (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            نتایج «{submitted || "همه محصولات"}
            »: {result.total} محصول
          </p>

          {result.items.length === 0 ? (
            <p className="text-sm text-muted">محصولی پیدا نشد.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {result.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled || selecting}
                  onClick={() => void selectProduct(item.id)}
                  className="min-h-11 rounded-xl border border-border p-3 text-right text-sm text-ink hover:bg-canvas disabled:opacity-50"
                >
                  <span className="block font-medium">{item.name}</span>

                  <span className="mt-1 block text-xs text-muted">انتخاب و دریافت تنوع‌ها</span>
                </button>
              ))}
            </div>
          )}

          {/*
           * ========================================
           * 13. SERVER PAGINATION
           * ========================================
           */}

          {result.pages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
              <button
                type="button"
                disabled={disabled || searching || selecting || result.page <= 1}
                onClick={() => void searchProducts(submitted, result.page - 1)}
                className="min-h-10 rounded-lg border border-border px-4 disabled:opacity-40"
              >
                قبلی
              </button>

              <span className="text-muted">
                صفحه {result.page} از {result.pages}
              </span>

              <button
                type="button"
                disabled={disabled || searching || selecting || result.page >= result.pages}
                onClick={() => void searchProducts(submitted, result.page + 1)}
                className="min-h-10 rounded-lg border border-border px-4 disabled:opacity-40"
              >
                بعدی
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
