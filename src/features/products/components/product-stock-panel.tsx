"use client";

import { formatExpiry } from "@/features/inventory/lib/inventory-table-formatters";

import { useEffect, useState } from "react";

import { ApiError } from "@/shared/lib/api/api-error";

import type { ProductDetail } from "../schemas/product-schema";

import { getProductLots, type ProductLotsPage } from "../api/product-insights-api";

type Props = {
  variants: ProductDetail["variants"];

  refreshKey: number;
};

const formatter = new Intl.NumberFormat("fa-IR");

function stock(value: string | number): string {
  return formatter.format(BigInt(value));
}

export function ProductStockPanel({ variants, refreshKey }: Props) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");

  const [page, setPage] = useState(1);

  const [result, setResult] = useState<ProductLotsPage | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!variantId) {
      return;
    }

    const controller = new AbortController();

    let active = true;

    setLoading(true);
    setError(null);
    setResult(null);

    void getProductLots(variantId, page, controller.signal).then(
      (data) => {
        if (!active) {
          return;
        }

        setResult(data);
        setLoading(false);
      },

      (cause: unknown) => {
        if (!active || controller.signal.aborted) {
          return;
        }

        if (cause instanceof ApiError && cause.status === 401) {
          window.location.replace("/login");

          return;
        }

        setError("دریافت سری‌های موجودی ناموفق بود.");

        setLoading(false);
      },
    );

    return () => {
      active = false;

      controller.abort();
    };
  }, [variantId, page, refreshKey, retry]);

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-ink">موجودی تنوع‌ها</h2>

        <p className="mt-2 text-xs leading-6 text-muted">
          اعداد موجودی لحظه‌ای هستند. موجودی فیزیکی لزوماً قابل فروش نیست. اصلاح تعداد فقط در مدیریت
          سری‌های انبار انجام می‌شود.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {variants.map((variant) => (
          <button
            key={variant.id}
            type="button"
            onClick={() => {
              setVariantId(variant.id);

              setPage(1);
            }}
            aria-pressed={variant.id === variantId}
            className={`space-y-3 rounded-xl border p-4 text-right transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
              variant.id === variantId ? "border-brand bg-brand/5" : "border-border hover:bg-canvas"
            }`}
          >
            <div className="flex flex-wrap justify-between gap-2">
              <strong className="break-all text-sm text-ink">{variant.sku}</strong>

              <span className="text-xs text-muted">{variant.active ? "فعال" : "غیرفعال"}</span>
            </div>

            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-muted">فیزیکی</dt>

                <dd className="font-bold text-ink">{stock(variant.physical)}</dd>
              </div>

              <div>
                <dt className="text-muted">قابل فروش</dt>

                <dd className="font-bold text-ink">{stock(variant.available)}</dd>
              </div>

              <div>
                <dt className="text-muted">رزروشده</dt>

                <dd className="font-bold text-ink">{stock(variant.held)}</dd>
              </div>

              <div>
                <dt className="text-muted">متعهد ارسال</dt>

                <dd className="font-bold text-ink">{stock(variant.pending_dispatch)}</dd>
              </div>
            </dl>
          </button>
        ))}
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-ink">سری‌های موجودی تنوع انتخاب‌شده</h3>

          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            disabled={!variantId || loading}
            className="min-h-10 rounded-xl border border-border px-3 text-xs disabled:opacity-50"
          >
            به‌روزرسانی سری‌ها
          </button>
        </div>

        {loading && (
          <p role="status" className="text-sm text-muted">
            در حال دریافت سری‌ها...
          </p>
        )}

        {error && (
          <div role="alert" className="space-y-2 text-sm text-red-700">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="min-h-10 rounded-xl border border-border px-3"
            >
              تلاش مجدد
            </button>
          </div>
        )}

        {result && result.items.length === 0 && (
          <p className="rounded-xl bg-canvas p-4 text-sm text-muted">
            برای این تنوع سری موجودی ثبت نشده است.
          </p>
        )}

        {result && result.items.length > 0 && (
          <ul className="grid gap-3 md:grid-cols-2">
            {result.items.map((lot) => (
              <li key={lot.id} className="space-y-2 rounded-xl border border-border p-4 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="break-all text-ink">{lot.batch_code}</strong>

                  <span className={lot.sellable ? "text-green-700" : "text-red-700"}>
                    {lot.sellable ? "مجاز برای فروش" : "غیرقابل فروش"}
                  </span>
                </div>

                <p className="text-xs text-muted">تاریخ انقضا: {formatExpiry(lot.expires_on)}</p>

                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    فیزیکی: <b>{stock(lot.on_hand)}</b>
                  </div>

                  <div>
                    قابل فروش: <b>{stock(lot.available)}</b>
                  </div>

                  <div>
                    رزروشده: <b>{stock(lot.held)}</b>
                  </div>

                  <div>
                    متعهد: <b>{stock(lot.committed)}</b>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}

        {result && result.pages > 1 && (
          <nav
            aria-label="صفحه‌بندی سری‌های موجودی"
            className="flex flex-wrap items-center gap-3 text-sm"
          >
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(page - 1)}
              className="min-h-10 rounded-xl border border-border px-4 disabled:opacity-40"
            >
              قبلی
            </button>

            <span>
              صفحه {stock(result.page)} از {stock(result.pages)}
            </span>

            <button
              type="button"
              disabled={page >= result.pages || loading}
              onClick={() => setPage(page + 1)}
              className="min-h-10 rounded-xl border border-border px-4 disabled:opacity-40"
            >
              بعدی
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}
