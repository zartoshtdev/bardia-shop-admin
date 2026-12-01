"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { getProduct } from "@/features/products/api/products-api";

import type { ProductDetail } from "@/features/products/schemas/product-schema";

import { getInventoryLots } from "../api/inventory-api";

import { getProductInventoryLots } from "../api/inventory-product-lots";

import type { InventoryLotsFilters, InventoryLotsResponse } from "../schemas/inventory-schema";

import type { InventoryLoadState } from "../types/inventory-manager-types";

import { parseInventoryQuery } from "../lib/inventory-manager-query";

import { getInventoryErrorMessage } from "../lib/inventory-manager-errors";

import { InventoryFilters } from "./inventory-filters";

import { InventoryCreatePanel } from "./inventory-create-panel";

import { InventoryManagerHeader } from "./inventory-manager-parts/inventory-manager-header";

import { InventoryManagerInvalidQuery } from "./inventory-manager-parts/inventory-manager-invalid-query";

import { InventoryManagerStatus } from "./inventory-manager-parts/inventory-manager-status";

import { InventoryManagerResults } from "./inventory-manager-parts/inventory-manager-results";

import { InventoryManagerInformation } from "./inventory-manager-parts/inventory-manager-information";

/*
 * ==================================================
 * 06. INVENTORY MANAGER
 * ==================================================
 */

export function InventoryManager() {
  const router = useRouter();

  const searchParams = useSearchParams();

  /*
   * ================================================
   * 07. URL STATE
   * ================================================
   */

  const queryString = searchParams.toString();

  const parsedQuery = useMemo(() => parseInventoryQuery(queryString), [queryString]);

  /*
   * ================================================
   * 08. REMOTE DATA STATE
   * ================================================
   */

  const [loadState, setLoadState] = useState<InventoryLoadState | null>(null);

  /*
   * ================================================
   * 09. REQUEST CONTROL
   * ================================================
   */

  const abortControllerRef = useRef<AbortController | null>(null);

  const requestSequenceRef = useRef(0);

  /*
   * ================================================
   * 10. LOAD INVENTORY
   * ================================================
   */

  const reloadInventory = useCallback(async () => {
    const { filters, productId } = parsedQuery;

    if (!filters) {
      return;
    }

    /*
     * ============================================
     * 10.1. CANCEL PREVIOUS REQUEST
     * ============================================
     */

    abortControllerRef.current?.abort();

    const controller = new AbortController();

    abortControllerRef.current = controller;

    const requestId = ++requestSequenceRef.current;

    /*
     * ============================================
     * 10.2. ENTER LOADING STATE
     * ============================================
     */

    setLoadState((previous) => {
      const sameQuery = previous?.key === queryString;

      return {
        key: queryString,

        data: sameQuery ? previous.data : null,

        product: sameQuery ? previous.product : null,

        loading: true,

        error: null,

        loadedAt: sameQuery ? previous.loadedAt : null,
      };
    });

    /*
     * ============================================
     * 10.3. FETCH DATA
     * ============================================
     */

    try {
      let product: ProductDetail | null = null;

      let data: InventoryLotsResponse;

      if (productId) {
        /*
         * Product filtering:
         *
         * 1. Fetch full product details.
         * 2. Include inactive variants.
         * 3. Fetch all matching lots.
         * 4. Combine and paginate.
         */

        product = await getProduct(productId, controller.signal);

        data = await getProductInventoryLots(product, filters, controller.signal);
      } else {
        /*
         * Normal inventory filtering.
         *
         * Keep using the existing
         * backend inventory endpoint.
         */

        data = await getInventoryLots(filters, controller.signal);
      }

      /*
       * ==========================================
       * 10.4. IGNORE OUTDATED RESPONSES
       * ==========================================
       */

      if (controller.signal.aborted || requestId !== requestSequenceRef.current) {
        return;
      }

      /*
       * ==========================================
       * 10.5. STORE SUCCESS
       * ==========================================
       */

      setLoadState({
        key: queryString,

        data,

        product,

        loading: false,

        error: null,

        loadedAt: Date.now(),
      });
    } catch (error) {
      if (controller.signal.aborted || requestId !== requestSequenceRef.current) {
        return;
      }

      /*
       * ==========================================
       * 10.6. HANDLE ERROR
       * ==========================================
       */

      setLoadState((previous) => ({
        key: queryString,

        data: previous?.key === queryString ? previous.data : null,

        product: previous?.key === queryString ? previous.product : null,

        loading: false,

        error: getInventoryErrorMessage(error),

        loadedAt: previous?.key === queryString ? previous.loadedAt : null,
      }));
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [parsedQuery, queryString]);

  /*
   * ================================================
   * 11. FETCH ON URL CHANGE
   * ================================================
   */

  useEffect(() => {
    void reloadInventory();

    return () => {
      abortControllerRef.current?.abort();

      requestSequenceRef.current += 1;
    };
  }, [reloadInventory]);

  /*
   * ================================================
   * 12. NAVIGATION HELPER
   * ================================================
   */

  function navigate(params: URLSearchParams) {
    const nextQuery = params.toString();

    const href = nextQuery ? `/inventory?${nextQuery}` : "/inventory";

    router.push(href, {
      scroll: false,
    });
  }

  /*
   * ================================================
   * 13. UPDATE FILTERS
   * ================================================
   */

  function updateFilters(changes: Partial<InventoryLotsFilters>) {
    const params = new URLSearchParams(queryString);

    const keys = Object.keys(changes) as Array<keyof InventoryLotsFilters>;

    for (const key of keys) {
      const value = changes[key];

      if (value === undefined || value === null) {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    }

    /*
     * Reset page when ordinary filters change.
     */

    if (!Object.prototype.hasOwnProperty.call(changes, "page")) {
      params.delete("page");
    }

    /*
     * product_id is frontend-only.
     *
     * Preserve it when changing expiry,
     * sort or page size.
     */

    navigate(params);
  }

  /*
   * ================================================
   * 14. SELECT PRODUCT
   * ================================================
   */

  function selectProduct(product: ProductDetail) {
    const params = new URLSearchParams(queryString);

    params.set("product_id", product.id);

    /*
     * Product and variant filters
     * must not be combined.
     */

    params.delete("variant_id");

    params.delete("page");

    navigate(params);
  }

  /*
   * ================================================
   * 15. CLEAR PRODUCT FILTER
   * ================================================
   */

  function clearProduct() {
    const params = new URLSearchParams(queryString);

    params.delete("product_id");

    params.delete("page");

    navigate(params);
  }

  /*
   * ================================================
   * 16. CURRENT STATE
   * ================================================
   */

  const currentState = loadState?.key === queryString ? loadState : null;

  const data = currentState?.data ?? null;

  const loading = currentState?.loading ?? Boolean(parsedQuery.filters);

  const loadError = currentState?.error ?? null;

  const filters = parsedQuery.filters;

  /*
   * Expiry-card navigation:
   *
   * Wait until the requested inventory data
   * has finished loading before scrolling.
   *
   * This avoids stopping too early when
   * navigating from inventory settings.
   *
   * The landing point is responsive to
   * viewport and filter-panel dimensions.
   */
  useEffect(() => {
    if (window.location.hash !== "#inventory-expiry-focus") {
      return;
    }

    const expiry = new URLSearchParams(queryString).get("expiry");

    if (expiry !== "near" && expiry !== "expired") {
      return;
    }

    // Wait for the correct filtered response.
    if (!currentState || currentState.key !== queryString || currentState.loading) {
      return;
    }

    let frame = 0;

    const timer = window.setTimeout(() => {
      frame = window.requestAnimationFrame(() => {
        const target = document.getElementById("inventory-filters");

        if (!target) {
          return;
        }

        /*
         * Responsive expiry-filter landing.
         *
         * Keep the beginning of the filter panel
         * visible on short phones, landscape
         * screens, tablets and desktops.
         *
         * visualViewport accounts for mobile
         * browser chrome when available.
         */
        const viewportHeight = window.visualViewport?.height ?? window.innerHeight;

        const targetRect = target.getBoundingClientRect();

        /*
         * Smaller screens get a smaller gap.
         * Larger screens retain comfortable
         * breathing room above the panel.
         */
        const topGap = Math.min(56, Math.max(12, viewportHeight * 0.07));

        /*
         * Align the filter panel near the
         * viewport top, without hiding its
         * heading on compact screens.
         */
        /*
         * Desktop keeps the existing panel landing.
         *
         * On tablets and phones, use the actual
         * expiry-select position instead of guessing
         * from the filter panel's changing height.
         */
        const expirySelect = document.getElementById("inventory-expiry");

        const viewportWidth = window.visualViewport?.width ?? window.innerWidth;

        const compactLayout = viewportWidth < 1024 || viewportHeight < 700;

        let desiredTop = window.scrollY + targetRect.top - topGap;

        if (compactLayout && expirySelect) {
          const selectRect = expirySelect.getBoundingClientRect();

          /*
           * Keep the active expiry select around
           * the upper third of the visible screen.
           *
           * Its label remains visible above it.
           * This works for portrait and landscape.
           */
          const visibleTop = Math.min(120, Math.max(48, viewportHeight * 0.28));

          desiredTop = window.scrollY + selectRect.top - visibleTop;
        }

        /*
         * Never request a scroll position
         * beyond the actual document height.
         */
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

        const top = Math.min(maxScroll, Math.max(0, desiredTop));

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        window.scrollTo({
          top,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      });
    }, 180);

    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [queryString, currentState]);

  /*
   * ================================================
   * 17. RENDER
   * ================================================
   */

  return (
    <div className="space-y-6">
      <InventoryManagerHeader
        loading={loading}
        filters={filters}
        reloadInventory={reloadInventory}
      />

      <InventoryManagerInvalidQuery filters={filters} parsedQuery={parsedQuery} />
      {/*
       * ============================================
       * 20. VALID INVENTORY VIEW
       * ============================================
       */}

      {filters && (
        <>
          {/*
           * ========================================
           * 20.1. CREATE INVENTORY LOT
           * ========================================
           */}

          <InventoryCreatePanel
            onRefresh={() => {
              void reloadInventory();
            }}
          />

          {/*
           * ========================================
           * 20.2. INVENTORY FILTERS
           * ========================================
           */}

          <InventoryFilters
            filters={filters}

            onChange={updateFilters}

            productId={parsedQuery.productId}

            selectedProduct={currentState?.product ?? null}

            onProductSelect={selectProduct}

            onClearProduct={clearProduct}
          />

          <InventoryManagerStatus
            currentState={currentState}
            loadError={loadError}
            data={data}
            loading={loading}
            reloadInventory={reloadInventory}
          />

          <InventoryManagerResults
            data={data}
            filters={filters}
            loading={loading}
            loadError={loadError}
            reloadInventory={reloadInventory}
            updateFilters={updateFilters}
          />

          <InventoryManagerInformation />
        </>
      )}
    </div>
  );
}
