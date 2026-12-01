"use client";

import {
  useState,
} from "react";

import type {
  ProductDetail,
} from "../schemas/product-schema";

import {
  ProductDetailGallery,
} from "./product-detail-gallery";

type Variant =
  ProductDetail["variants"][number];

const formatter =
  new Intl.NumberFormat("fa-IR");

function toman(value: string): string {
  return `${formatter.format(
    BigInt(value),
  )} تومان`;
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat(
    "fa-IR",
    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Asia/Tehran",
    },
  ).format(new Date(value));
}

export function ProductVariantCard({
  variant,
}: {
  variant: Variant;
}) {
  const [showImages, setShowImages] =
    useState(false);

  return (
    <article className="min-w-0 space-y-4 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="break-all text-sm font-bold text-ink">
          {variant.sku}
        </h3>

        <span className="text-xs text-muted">
          {variant.active
            ? "فعال"
            : "غیرفعال"}
        </span>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted">
            قیمت پایه
          </dt>

          <dd className="font-semibold text-ink">
            {toman(variant.price_toman)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted">
            قیمت مؤثر فعلی
          </dt>

          <dd className="font-semibold text-ink">
            {toman(
              variant.current_price_toman,
            )}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted">
            حد هشدار موجودی
          </dt>

          <dd className="text-ink">
            {variant.low_stock_threshold ===
            null
              ? "تعیین نشده"
              : formatter.format(
                  variant.low_stock_threshold,
                )}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted">
            قیمت تخفیف زمان‌بندی‌شده
          </dt>

          <dd className="text-ink">
            {variant.discount_price_toman ===
            null
              ? "بدون تخفیف"
              : toman(
                  variant.discount_price_toman,
                )}
          </dd>
        </div>
      </dl>

      {variant.discount_start &&
        variant.discount_end && (
          <p className="text-xs leading-6 text-muted">
            زمان تخفیف (تهران):{" "}
            {formatTime(
              variant.discount_start,
            )}
            {" تا "}
            {formatTime(
              variant.discount_end,
            )}
          </p>
        )}

      {Object.keys(variant.options).length >
        0 && (
        <dl className="flex flex-wrap gap-2 text-xs">
          {Object.entries(
            variant.options,
          ).map(([key, value]) => (
            <div
              key={key}
              className="rounded-lg bg-canvas px-3 py-2"
            >
              <dt className="text-muted">
                {key}
              </dt>

              <dd className="font-semibold text-ink">
                {Array.isArray(value)
                  ? value.join("، ")
                  : typeof value === "boolean"
                    ? value
                      ? "بله"
                      : "خیر"
                    : String(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {variant.images.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() =>
              setShowImages(
                (value) => !value,
              )
            }
            className="min-h-10 rounded-xl border border-border px-4 text-xs text-ink"
          >
            {showImages
              ? "بستن تصاویر تنوع"
              : `نمایش تصاویر تنوع (${formatter.format(
                  variant.images.length,
                )})`}
          </button>

          {showImages && (
            <div className="mt-3">
              <ProductDetailGallery
                title="تصاویر اختصاصی تنوع"
                images={variant.images}
              />
            </div>
          )}
        </div>
      )}
    </article>
  );
}