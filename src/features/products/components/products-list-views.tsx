"use client";

import Link from "next/link";

import type {
  ProductListItem,
} from "../schemas/product-schema";

import type {
  NamedOption,
} from "../hooks/use-products-catalog";

import {
  formatCount,
  formatCreatedAt,
  formatToman,
  optionName,
  ProductStatusBadge,
  ProductThumbnail,
  MatchedVariantSummary,
} from "./product-list-primitives";

type Props = {
  items: ProductListItem[];

  categories: NamedOption[];

  brands: NamedOption[];
};

const actionClass =
  "inline-flex min-h-10 items-center justify-center rounded-xl border border-border px-3 text-xs font-semibold text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand";

function ProductActions({
  product,
}: {
  product: ProductListItem;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href={`/products/${product.id}`}
        aria-label={`جزئیات محصول ${product.name}`}
        className={actionClass}
      >
        جزئیات
      </Link>

      <Link
        href={`/products/${product.id}/edit`}
        aria-label={`ویرایش محصول ${product.name}`}
        className={actionClass}
      >
        ویرایش
      </Link>
    </div>
  );
}

export function ProductsListViews({
  items,
  categories,
  brands,
}: Props) {
  return (
    <>
      {/* Mobile and tablet */}

      <ul
        aria-label="محصولات"
        className="grid gap-3 p-4 md:grid-cols-2 lg:hidden"
      >
        {items.map((product) => {
          const sample =
            product.matched_variants[0];

          return (
            <li
              key={product.id}
              className="min-w-0 space-y-4 rounded-xl border border-border p-4"
            >
              <div className="flex items-start gap-3">
                <ProductThumbnail
                  product={product}
                  large
                />

                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-sm font-bold text-ink [overflow-wrap:anywhere]">
                    {product.name}
                  </h3>

                  <p className="mt-1 text-xs text-muted">
                    ایجاد:{" "}
                    {formatCreatedAt(
                      product.created_at,
                    )}
                  </p>

                  <div className="mt-2">
                    <ProductStatusBadge
                      status={product.status}
                    />
                  </div>
                </div>
              </div>

              <dl className="space-y-3 border-t border-border pt-4 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">
                    دسته‌بندی
                  </dt>

                  <dd className="break-words font-medium text-ink">
                    {optionName(
                      product.category_id,
                      categories,
                    )}
                  </dd>
                </div>

                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">
                    برند
                  </dt>

                  <dd className="font-medium text-ink">
                    {optionName(
                      product.brand_id,
                      brands,
                    )}
                  </dd>
                </div>

                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">
                    تنوع‌های مطابق فیلتر
                  </dt>

                  <dd>
                    <MatchedVariantSummary
                      variants={
                        product.matched_variants
                      }
                    />
                  </dd>
                </div>

                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">
                    قیمت مؤثر تنوع نمونه
                  </dt>

                  <dd className="font-semibold text-ink">
                    {sample
                      ? formatToman(
                          sample.price_toman,
                        )
                      : "—"}
                  </dd>
                </div>

                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">
                    قابل فروش همان تنوع
                  </dt>

                  <dd className="font-medium text-ink">
                    {sample
                      ? formatCount(
                          sample.available,
                        )
                      : "—"}
                  </dd>
                </div>
              </dl>

              <ProductActions
                product={product}
              />
            </li>
          );
        })}
      </ul>

      {/* Desktop table */}

      <div className="hidden w-full overflow-x-auto lg:block">
        <table className="w-full min-w-[1050px] border-collapse text-right">
          <thead className="bg-canvas">
            <tr className="text-xs font-semibold text-muted">
              <th
                scope="col"
                className="px-5 py-4"
              >
                محصول
              </th>

              <th
                scope="col"
                className="px-5 py-4"
              >
                دسته و برند
              </th>

              <th
                scope="col"
                className="px-5 py-4"
              >
                وضعیت
              </th>

              <th
                scope="col"
                className="px-5 py-4"
              >
                تنوع مطابق
              </th>

              <th
                scope="col"
                className="px-5 py-4"
              >
                قیمت مؤثر نمونه
              </th>

              <th
                scope="col"
                className="px-5 py-4"
              >
                موجودی نمونه
              </th>

              <th
                scope="col"
                className="px-5 py-4"
              >
                عملیات
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {items.map((product) => {
              const sample =
                product.matched_variants[0];

              return (
                <tr
                  key={product.id}
                  className="hover:bg-canvas/60"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <ProductThumbnail
                        product={product}
                      />

                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-ink [overflow-wrap:anywhere]">
                          {product.name}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {formatCreatedAt(
                            product.created_at,
                          )}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {formatCount(
                            product.images.length,
                          )}{" "}
                          تصویر محصول
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-sm text-ink">
                    <p>
                      {optionName(
                        product.category_id,
                        categories,
                      )}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {optionName(
                        product.brand_id,
                        brands,
                      )}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <ProductStatusBadge
                      status={product.status}
                    />
                  </td>

                  <td className="px-5 py-4">
                    <MatchedVariantSummary
                      variants={
                        product.matched_variants
                      }
                    />
                  </td>

                  <td className="px-5 py-4 text-sm font-semibold text-ink">
                    {sample
                      ? formatToman(
                          sample.price_toman,
                        )
                      : "—"}
                  </td>

                  <td className="px-5 py-4 text-sm text-ink">
                    {sample
                      ? formatCount(
                          sample.available,
                        )
                      : "—"}
                  </td>

                  <td className="px-5 py-4">
                    <ProductActions
                      product={product}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="border-t border-border px-5 py-3 text-xs leading-6 text-muted">
        تنوع‌ها، قیمت و موجودی این فهرست فقط مربوط
        به موارد مطابق فیلتر هستند؛ برای دیدن
        تمام تنوع‌ها، جزئیات محصول را باز کنید.
      </p>
    </>
  );
}