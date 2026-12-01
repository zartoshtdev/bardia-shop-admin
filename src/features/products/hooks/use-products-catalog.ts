"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";
import { browserApi } from "@/shared/lib/api/browser-client";
import { getBrands } from "@/features/brands/api/brands-api";

import { getProducts } from "../api/products-api";

import type {
  ProductListResponse,
} from "../schemas/product-schema";

import {
  buildProductsPageUrl,
  getProductFilterError,
  readProductListFilters,
  type ProductListFilters,
} from "../shared/lib/product-query";

export type NamedOption = {
  id: string;
  name: string;
};

const namedOptionsSchema = z.array(
  z.object({
    id: z.uuid(),
    name: z.string(),
  }),
);

function requestErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "اتصال به سرور برقرار نشد؛ دوباره تلاش کنید.";
  }

  if (error.code === "INVALID_RESPONSE") {
    return "پاسخ فهرست محصولات معتبر نیست.";
  }

  if (error.code === "TIMEOUT") {
    return "دریافت محصولات بیش از حد طول کشید.";
  }

  if (
    error.code === "RATE_LIMIT" ||
    error.status === 429
  ) {
    return "درخواست‌ها بیش از حد مجاز هستند. کمی بعد تلاش کنید.";
  }

  if (
    error.code === "VALIDATION_ERROR" ||
    error.status === 400
  ) {
    return "فیلترهای انتخاب‌شده معتبر نیستند.";
  }

  if (error.status === 403) {
    return "مجوز مشاهده محصولات را ندارید.";
  }

  return "دریافت فهرست محصولات ناموفق بود.";
}

export function useProductsCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryString = searchParams.toString();

  const filters = useMemo(
    () =>
      readProductListFilters(
        new URLSearchParams(queryString),
      ),
    [queryString],
  );

  const [draftQuery, setDraftQuery] = useState(
    filters.q,
  );

  const [result, setResult] =
    useState<ProductListResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [reloadVersion, setReloadVersion] =
    useState(0);

  const [brands, setBrands] =
    useState<NamedOption[]>([]);

  const [categories, setCategories] =
    useState<NamedOption[]>([]);

  const [lookupNotice, setLookupNotice] =
    useState(false);

  /*
   * Keep search input synchronized
   * with browser navigation.
   */

  useEffect(() => {
    setDraftQuery(filters.q);
  }, [filters.q]);

  /*
   * Debounced product search.
   */

  useEffect(() => {
    const query = draftQuery
      .trim()
      .slice(0, 200);

    if (query === filters.q) {
      return;
    }

    const timeout = window.setTimeout(() => {
      router.replace(
        buildProductsPageUrl({
          ...filters,
          q: query,
          page: 1,
        }),
        {
          scroll: false,
        },
      );
    }, 450);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [draftQuery, filters, router]);

  /*
   * Load category and brand names.
   */

  useEffect(() => {
    let active = true;

    setLookupNotice(false);

    void Promise.allSettled([
      getBrands(),

      browserApi<unknown>(
        "/api/admin/categories",
      ),
    ]).then(
      ([brandResult, categoryResult]) => {
        if (!active) {
          return;
        }

        const failures = [
          brandResult,
          categoryResult,
        ].filter(
          (item) => item.status === "rejected",
        );

        if (
          failures.some(
            (item) =>
              item.status === "rejected" &&
              item.reason instanceof ApiError &&
              item.reason.status === 401,
          )
        ) {
          window.location.replace("/login");
          return;
        }

        if (brandResult.status === "fulfilled") {
          setBrands(
            brandResult.value.map(
              ({ id, name }) => ({
                id,
                name,
              }),
            ),
          );
        } else {
          setBrands([]);
          setLookupNotice(true);
        }

        if (
          categoryResult.status === "fulfilled"
        ) {
          const parsed =
            namedOptionsSchema.safeParse(
              categoryResult.value,
            );

          if (parsed.success) {
            setCategories(parsed.data);
          } else {
            setCategories([]);
            setLookupNotice(true);
          }
        } else {
          setCategories([]);
          setLookupNotice(true);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [reloadVersion]);

  /*
   * Load products.
   *
   * Abort outdated requests so previous
   * filters cannot overwrite new results.
   */

  useEffect(() => {
    let active = true;

    const controller = new AbortController();

    const filterError =
      getProductFilterError(filters);

    setResult(null);
    setError(filterError);
    setLoading(filterError === null);

    if (filterError === null) {
      void getProducts(
        filters,
        controller.signal,
      ).then(
        (response) => {
          if (!active) {
            return;
          }

          setResult(response);
          setError(null);
          setLoading(false);
        },

        (cause: unknown) => {
          if (
            !active ||
            controller.signal.aborted
          ) {
            return;
          }

          if (
            cause instanceof ApiError &&
            cause.status === 401
          ) {
            window.location.replace("/login");
            return;
          }

          setError(
            requestErrorMessage(cause),
          );

          setLoading(false);
        },
      );
    }

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, reloadVersion]);

  /*
   * Update URL-based filters.
   */

  function changeFilters(
    changes: Partial<ProductListFilters>,
    preservePage = false,
  ) {
    const next: ProductListFilters = {
      ...filters,
      ...changes,

      page: preservePage
        ? changes.page ?? filters.page
        : 1,
    };

    router.replace(
      buildProductsPageUrl(next),
      {
        scroll: false,
      },
    );
  }

  function clearFilters() {
    setDraftQuery("");

    router.replace("/products", {
      scroll: false,
    });
  }

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.category_id ||
      filters.brand_id ||
      filters.status ||
      filters.min_price ||
      filters.max_price ||
      filters.stock ||
      filters.discount ||
      filters.expiry ||
      filters.created_from ||
      filters.created_to,
  );

  return {
    filters,

    draftQuery,
    setDraftQuery,

    result,
    loading,
    error,

    brands,
    categories,

    lookupNotice,
    hasActiveFilters,

    changeFilters,
    clearFilters,

    reloadProducts: () =>
      setReloadVersion(
        (value) => value + 1,
      ),
  };
}