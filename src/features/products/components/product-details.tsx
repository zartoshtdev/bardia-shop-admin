"use client";

/*
 * ==================================================
 * 01. IMPORTS
 * ==================================================
 */

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import { z } from "zod";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  browserApi,
} from "@/shared/lib/api/browser-client";

import {
  getBrands,
} from "@/features/brands/api/brands-api";

import {
  getProduct,
} from "../api/products-api";

import type {
  ProductDetail,
} from "../schemas/product-schema";

import {
  ProductDetailGallery,
} from "./product-detail-gallery";

import {
  ProductVariantCard,
} from "./product-variant-card";

import {
  ProductStockPanel,
} from "./product-stock-panel";

import {
  ProductHistoryPanel,
} from "./product-history-panel";

/*
 * ==================================================
 * 02. TYPES
 * ==================================================
 */

type Props = {
  productId: string;
};

type Lookup =
  Record<string, string>;

/*
 * ==================================================
 * 03. VALIDATION
 * ==================================================
 */

const categoriesSchema = z.array(
  z.object({
    id: z.uuid(),
    name: z.string(),
  }),
);

/*
 * ==================================================
 * 04. PRODUCT STATUS LABELS
 * ==================================================
 */

const statuses: Record<
  ProductDetail["status"],
  string
> = {
  draft: "پیش‌نویس",

  published: "منتشرشده",

  archived: "آرشیوشده",
};

/*
 * ==================================================
 * 05. DATE FORMATTER
 * ==================================================
 */

function formatTime(
  value: string,
): string {
  return new Intl.DateTimeFormat(
    "fa-IR",
    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Asia/Tehran",
    },
  ).format(new Date(value));
}

/*
 * ==================================================
 * 06. ATTRIBUTE FORMATTER
 * ==================================================
 */

function attributeText(
  value:
    | string
    | number
    | boolean
    | string[],
): string {
  if (Array.isArray(value)) {
    return value.join("، ");
  }

  if (
    typeof value === "boolean"
  ) {
    return value
      ? "بله"
      : "خیر";
  }

  return String(value);
}

/*
 * ==================================================
 * 07. PRODUCT DETAILS
 * ==================================================
 */

export function ProductDetails({
  productId,
}: Props) {
  /*
   * ================================================
   * 08. PRODUCT STATE
   * ================================================
   */

  const [
    product,
    setProduct,
  ] = useState<ProductDetail | null>(
    null,
  );

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState<string | null>(
    null,
  );

  const [
    refreshKey,
    setRefreshKey,
  ] = useState(0);

  /*
   * ================================================
   * 09. DISPLAY NAME STATE
   * ================================================
   */

  const [
    names,
    setNames,
  ] = useState<{
    categories: Lookup;

    brands: Lookup;
  }>({
    categories: {},

    brands: {},
  });

  /*
   * ================================================
   * 10. LOAD COMPLETE PRODUCT DETAILS
   * ================================================
   */

  useEffect(() => {
    const controller =
      new AbortController();

    let active = true;

    setProduct(null);
    setError(null);
    setLoading(true);

    /*
     * ----------------------------------------------
     * 10.1. VALIDATE PRODUCT ID
     * ----------------------------------------------
     */

    if (
      !z.uuid().safeParse(
        productId,
      ).success
    ) {
      setError(
        "شناسه محصول معتبر نیست.",
      );

      setLoading(false);

      return () => {
        active = false;
      };
    }

    /*
     * ----------------------------------------------
     * 10.2. FETCH PRODUCT
     * ----------------------------------------------
     */

    void getProduct(
      productId,
      controller.signal,
    ).then(
      (data) => {
        if (!active) {
          return;
        }

        setProduct(data);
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
          window.location.replace(
            "/login",
          );

          return;
        }

        setError(
          cause instanceof ApiError &&
            cause.status === 404
            ? "محصول موردنظر پیدا نشد."
            : "دریافت جزئیات محصول ناموفق بود.",
        );

        setLoading(false);
      },
    );

    return () => {
      active = false;

      controller.abort();
    };
  }, [
    productId,
    refreshKey,
  ]);

  /*
   * ================================================
   * 11. LOAD DISPLAY NAMES
   * ================================================
   *
   * Keep brand and category requests
   * independent from product details.
   */

  useEffect(() => {
    let active = true;

    void Promise.allSettled([
      getBrands(),

      browserApi<unknown>(
        "/api/admin/categories",
        {
          method: "GET",
        },
      ),
    ]).then(
      ([
        brandResult,
        categoryResult,
      ]) => {
        if (!active) {
          return;
        }

        const brands: Lookup = {};

        const categories: Lookup = {};

        /*
         * ------------------------------------------
         * 11.1. BRAND NAMES
         * ------------------------------------------
         */

        if (
          brandResult.status ===
          "fulfilled"
        ) {
          for (
            const brand of
            brandResult.value
          ) {
            brands[brand.id] =
              brand.name;
          }
        }

        /*
         * ------------------------------------------
         * 11.2. CATEGORY NAMES
         * ------------------------------------------
         */

        if (
          categoryResult.status ===
          "fulfilled"
        ) {
          const parsed =
            categoriesSchema.safeParse(
              categoryResult.value,
            );

          if (parsed.success) {
            for (
              const category of
              parsed.data
            ) {
              categories[category.id] =
                category.name;
            }
          }
        }

        setNames({
          brands,
          categories,
        });
      },
    );

    return () => {
      active = false;
    };
  }, []);

  /*
   * ================================================
   * 12. LOADING STATE
   * ================================================
   */

  if (loading) {
    return (
      <p
        role="status"
        className="rounded-2xl bg-surface p-8 text-center text-muted"
      >
        در حال دریافت جزئیات محصول...
      </p>
    );
  }

  /*
   * ================================================
   * 13. ERROR STATE
   * ================================================
   */

  if (error || !product) {
    return (
      <section
        role="alert"
        className="space-y-4 rounded-2xl border border-border bg-surface p-6"
      >
        <p className="text-red-700">
          {error ??
            "جزئیات محصول در دسترس نیست."}
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              setRefreshKey(
                (value) =>
                  value + 1,
              )
            }
            className="min-h-11 rounded-xl border border-border px-4"
          >
            تلاش مجدد
          </button>

          <Link
            href="/products"
            className="inline-flex min-h-11 items-center rounded-xl border border-border px-4"
          >
            بازگشت
          </Link>
        </div>
      </section>
    );
  }

  /*
   * ================================================
   * 14. PRODUCT DETAILS UI
   * ================================================
   */

  return (
    <div className="space-y-6">
      {/*
       * ============================================
       * 15. PAGE HEADER
       * ============================================
       */}

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div>
          <h1 className="text-xl font-bold text-ink">
            {product.name}
          </h1>

          <p className="mt-2 text-sm text-muted">
            وضعیت:{" "}
            {statuses[
              product.status
            ]}
            {" | "}
            نسخه:{" "}
            {product.version}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm"
          >
            فهرست محصولات
          </Link>

          <Link
            href={`/products/${product.id}/edit`}
            className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-bold text-white"
          >
            ویرایش محصول
          </Link>

          {/*
           * ========================================
           * 15.1. INVENTORY NAVIGATION
           * ========================================
           */}

          <Link
            href="/inventory"
            className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium text-ink hover:bg-canvas"
          >
            مدیریت انبار
          </Link>

          <button
            type="button"
            onClick={() =>
              setRefreshKey(
                (value) =>
                  value + 1,
              )
            }
            className="min-h-11 rounded-xl border border-border px-4 text-sm"
          >
            تازه‌سازی
          </button>
        </div>
      </header>

      {/*
       * ============================================
       * 16. PRODUCT INFORMATION
       * ============================================
       */}

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-bold text-ink">
          اطلاعات محصول
        </h2>

        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">
              دسته‌بندی
            </dt>

            <dd className="font-medium text-ink">
              {names.categories[
                product.category_id
              ] ?? "نامشخص"}
            </dd>
          </div>

          <div>
            <dt className="text-muted">
              برند
            </dt>

            <dd className="font-medium text-ink">
              {product.brand_id
                ? names.brands[
                    product.brand_id
                  ] ?? "نامشخص"
                : "بدون برند"}
            </dd>
          </div>

          <div>
            <dt className="text-muted">
              ایجاد
            </dt>

            <dd className="text-ink">
              {formatTime(
                product.created_at,
              )}
            </dd>
          </div>

          <div>
            <dt className="text-muted">
              آخرین ویرایش
            </dt>

            <dd className="text-ink">
              {formatTime(
                product.updated_at,
              )}
            </dd>
          </div>
        </dl>

        {product.description && (
          <p className="whitespace-pre-wrap break-words text-sm leading-8 text-ink">
            {product.description}
          </p>
        )}

        {/*
         * ========================================
         * 16.1. PRODUCT ATTRIBUTES
         * ========================================
         */}

        {Object.keys(
          product.attributes,
        ).length > 0 && (
          <dl className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
            {Object.entries(
              product.attributes,
            ).map(
              ([key, value]) => (
                <div key={key}>
                  <dt className="text-muted">
                    {key}
                  </dt>

                  <dd className="break-words font-medium text-ink">
                    {attributeText(
                      value,
                    )}
                  </dd>
                </div>
              ),
            )}
          </dl>
        )}
      </section>

      {/*
       * ============================================
       * 17. PRODUCT GALLERY
       * ============================================
       */}

      <ProductDetailGallery
        title="تصاویر اصلی محصول"
        images={product.images}
      />

      {/*
       * ============================================
       * 18. ALL PRODUCT VARIANTS
       * ============================================
       *
       * Each variant gets a direct link to
       * its real inventory lots.
       *
       * The inventory URL uses variant_id,
       * not product_id.
       */}

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-bold text-ink">
            تمام تنوع‌ها (فعال و غیرفعال)
          </h2>

          <p className="mt-2 text-sm leading-7 text-muted">
            برای مشاهده سری‌های موجودی هر
            تنوع، از دکمه همان تنوع استفاده
            کنید.
          </p>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          {product.variants.map(
            (variant) => (
              <div
                key={variant.id}
                className="space-y-3"
              >
                {/*
                 * ==================================
                 * 18.1. EXISTING VARIANT CARD
                 * ==================================
                 */}

                <ProductVariantCard
                  variant={variant}
                />

                {/*
                 * ==================================
                 * 18.2. INVENTORY LINK
                 * ==================================
                 */}

                <Link
                  href={`/inventory?variant_id=${encodeURIComponent(
                    variant.id,
                  )}`}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-brand/30 bg-brand/5 px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand/10"
                >
                  مشاهده موجودی و سری‌های این تنوع
                </Link>
              </div>
            ),
          )}
        </div>
      </section>

      {/*
       * ============================================
       * 19. EXISTING STOCK PANEL
       * ============================================
       *
       * Preserve the current product stock panel.
       *
       * No stock totals are recalculated here.
       */}

      <ProductStockPanel
        key={`${product.id}-stock`}
        variants={product.variants}
        refreshKey={refreshKey}
      />

      {/*
       * ============================================
       * 20. EXISTING PRODUCT HISTORY
       * ============================================
       */}

      <ProductHistoryPanel
        productId={product.id}
        refreshKey={refreshKey}
      />
    </div>
  );
}