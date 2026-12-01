"use client";

import { formatExpiry } from "@/features/inventory/lib/inventory-table-formatters";

import { useEffect, useState } from "react";
import Link from "next/link";

import { ApiError } from "@/shared/lib/api/api-error";
import { getOrderDetails } from "../api/orders-api";
import { OrderActions } from "./order-actions";
import { OrderAudit } from "./order-audit";

import type { OrderDetail } from "../schemas/orders-schema";

const numbers = new Intl.NumberFormat("fa-IR");

const dates = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  dateStyle: "medium",
  timeStyle: "short",
});

const statuses = {
  pending: "در انتظار ارسال",
  shipped: "ارسال‌شده",
  cancelled: "لغوشده",
};

const allocationStatuses = {
  held: "رزرو موقت",
  committed: "تخصیص فعلی",
  shipped: "ارسال‌شده",
  released: "تخصیص آزادشده",
};

type Item = OrderDetail["items"][number];

function money(value: string) {
  return `${numbers.format(BigInt(value))} تومان`;
}

function displayValue(value: string | number | boolean | string[]) {
  if (Array.isArray(value)) return value.join("، ");
  if (typeof value === "boolean") {
    return value ? "بله" : "خیر";
  }
  return String(value);
}

function Attributes({
  title,
  values,
  labels,
}: {
  title: string;
  values: Item["options"];
  labels: Item["attribute_labels"];
}) {
  const entries = Object.entries(values);

  if (!entries.length) return null;

  return (
    <div className="mt-4">
      <h4 className="text-xs font-bold text-muted">{title}</h4>

      <dl className="mt-2 grid gap-2 sm:grid-cols-2">
        {entries.map(([key, value]) => (
          <div key={key} className="rounded-lg bg-canvas p-3 text-sm">
            <dt className="text-muted">{labels[key]?.label ?? key}</dt>

            <dd className="mt-1 font-medium text-ink">
              {displayValue(value)}
              {labels[key]?.unit ? ` ${labels[key].unit}` : ""}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function OrderDetails({ id }: { id: string }) {
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      setDetail(null);

      try {
        const result = await getOrderDetails(id, controller.signal);

        if (!controller.signal.aborted) {
          setDetail(result);
        }
      } catch (cause) {
        if (controller.signal.aborted) return;

        setError(cause instanceof ApiError ? cause.message : "دریافت جزئیات سفارش انجام نشد.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [id, reload]);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/orders" className="text-sm text-brand">
              بازگشت به سفارش‌ها
            </Link>

            <h1 className="mt-3 text-2xl font-bold text-ink">جزئیات سفارش</h1>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => setReload((value) => value + 1)}
            className="min-h-11 rounded-xl bg-brand px-4 text-sm text-white disabled:opacity-40"
          >
            تازه‌سازی
          </button>
        </div>
      </header>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-900"
        >
          {notice}
        </p>
      )}

      {loading && (
        <p role="status" className="rounded-xl bg-surface p-6 text-sm text-muted">
          در حال دریافت جزئیات سفارش...
        </p>
      )}

      {error && (
        <section role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-800">{error}</p>

          <button
            type="button"
            onClick={() => setReload((value) => value + 1)}
            className="mt-3 text-sm underline"
          >
            تلاش مجدد
          </button>
        </section>
      )}

      {detail && (
        <>
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted">شماره سفارش</p>

                <h2 dir="ltr" className="mt-2 text-xl font-bold text-ink">
                  {detail.number}
                </h2>
              </div>

              <span className="rounded-xl bg-canvas px-4 py-2 text-sm font-semibold">
                {statuses[detail.status]}
              </span>
            </div>

            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">تاریخ ثبت</dt>
                <dd className="mt-1">{dates.format(new Date(detail.created_at))}</dd>
              </div>

              <div>
                <dt className="text-muted">آخرین به‌روزرسانی</dt>
                <dd className="mt-1">{dates.format(new Date(detail.updated_at))}</dd>
              </div>

              <div>
                <dt className="text-muted">کد رهگیری</dt>
                <dd className="mt-1">{detail.tracking ?? "ثبت نشده"}</dd>
              </div>

              {detail.reason && (
                <div>
                  <dt className="text-muted">دلیل لغو</dt>
                  <dd className="mt-1">{detail.reason}</dd>
                </div>
              )}
            </dl>
          </section>

          {detail.status === "pending" && (
            <OrderActions
              id={detail.id}
              number={detail.number}
              onCompleted={(message) => {
                setNotice(message);
                setReload((value) => value + 1);
              }}
            />
          )}

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 className="text-lg font-bold text-ink">اطلاعات خریدار و گیرنده</h2>

            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">شماره خریدار</dt>
                <dd dir="ltr" className="mt-1 text-right">
                  {detail.buyer_phone}
                </dd>
              </div>

              <div>
                <dt className="text-muted">نام گیرنده</dt>
                <dd className="mt-1">{detail.recipient.full_name}</dd>
              </div>

              <div>
                <dt className="text-muted">شماره گیرنده</dt>
                <dd dir="ltr" className="mt-1 text-right">
                  {detail.recipient.phone}
                </dd>
              </div>

              <div>
                <dt className="text-muted">کد پستی</dt>
                <dd className="mt-1">{detail.recipient.postal_code}</dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl bg-canvas p-4 text-sm">
              <p className="font-semibold">آدرس تحویل</p>
              <p className="mt-2 leading-7">
                {detail.recipient.province}، {detail.recipient.city}، {detail.recipient.address}
              </p>
            </div>

            {detail.recipient.notes && (
              <div className="mt-3 rounded-xl bg-canvas p-4 text-sm">
                <p className="font-semibold">یادداشت مشتری</p>
                <p className="mt-2">{detail.recipient.notes}</p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 className="text-lg font-bold text-ink">اقلام ثبت‌شده سفارش</h2>

            <div className="mt-4 space-y-4">
              {detail.items.map((item) => {
                const allocations = detail.allocations.filter(
                  (allocation) => allocation.variant_id === item.variant_id,
                );

                const currentState =
                  detail.status === "pending"
                    ? "committed"
                    : detail.status === "shipped"
                      ? "shipped"
                      : null;

                const current = allocations.filter(
                  (allocation) => allocation.state === currentState,
                );

                const previous = allocations.filter(
                  (allocation) => allocation.state !== currentState,
                );

                return (
                  <article key={item.variant_id} className="rounded-xl border border-border p-4">
                    <div className="flex flex-wrap gap-4">
                      <div className="flex flex-wrap gap-2">
                        {item.image_urls.slice(0, 3).map((url, index) => (
                          <img
                            key={`${url}-${index}`}
                            src={url}
                            alt={`${item.name} - تصویر ${index + 1}`}
                            loading="lazy"
                            className="h-24 w-24 rounded-xl border border-border bg-canvas object-cover"
                            onError={(event) => {
                              const image = event.currentTarget;

                              if (!image.src.includes("/api/media/placeholder.svg")) {
                                image.src = new URL(
                                  "/api/media/placeholder.svg",
                                  image.src,
                                ).toString();
                              } else {
                                image.style.display = "none";
                              }
                            }}
                          />
                        ))}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-ink">{item.name}</h3>

                        {item.brand && (
                          <p className="mt-1 text-sm text-muted">برند: {item.brand}</p>
                        )}

                        <p className="mt-1 text-xs text-muted">SKU: {item.sku}</p>

                        <p className="mt-3 text-sm">تعداد: {numbers.format(item.quantity)}</p>

                        <p className="mt-1 text-sm">قیمت واحد: {money(item.unit_price_toman)}</p>

                        <p className="mt-1 text-sm font-bold">
                          جمع:{" "}
                          {money(
                            (BigInt(item.quantity) * BigInt(item.unit_price_toman)).toString(),
                          )}
                        </p>
                      </div>
                    </div>

                    <Attributes
                      title="گزینه‌های تنوع"
                      values={item.options}
                      labels={item.attribute_labels}
                    />

                    <Attributes
                      title="ویژگی‌های محصول"
                      values={item.attributes}
                      labels={item.attribute_labels}
                    />

                    {current.length > 0 && (
                      <div className="mt-4 rounded-xl bg-blue-50 p-4">
                        <h4 className="text-sm font-bold text-blue-900">
                          {detail.status === "pending"
                            ? "سری‌های تخصیص‌یافته برای بسته‌بندی"
                            : "سری‌های ارسال‌شده"}
                        </h4>

                        {current.map((allocation) => (
                          <div
                            key={allocation.id}
                            className="mt-3 border-t border-blue-200 pt-3 text-sm"
                          >
                            <p>کد سری: {allocation.batch_code}</p>

                            <p>تعداد: {numbers.format(allocation.quantity)}</p>

                            <p>انقضا: {formatExpiry(allocation.expires_on)}</p>

                            <Link
                              href={`/inventory/history?lot_id=${encodeURIComponent(allocation.lot_id)}`}
                              className="mt-2 inline-block text-brand underline"
                            >
                              تاریخچه سری
                            </Link>
                          </div>
                        ))}
                      </div>
                    )}

                    {previous.length > 0 && (
                      <details className="mt-4 rounded-xl bg-canvas p-4">
                        <summary className="cursor-pointer text-sm font-bold">
                          سایر تخصیص‌ها و سوابق
                        </summary>

                        {previous.map((allocation) => (
                          <div
                            key={allocation.id}
                            className="mt-3 border-t border-border pt-3 text-sm"
                          >
                            <p>{allocationStatuses[allocation.state]}</p>

                            <p>کد سری: {allocation.batch_code}</p>

                            <p>تعداد: {numbers.format(allocation.quantity)}</p>
                          </div>
                        ))}
                      </details>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">جمع مبلغ کالاها</h2>

              <strong className="text-xl">{money(detail.total_toman)}</strong>
            </div>

            <p className="mt-3 text-sm leading-7 text-muted">
              هزینه ارسال در مبلغ کالاها محاسبه نشده و جداگانه هماهنگ می‌شود. این مبلغ به معنی
              پرداخت یا تسویه سفارش نیست.
            </p>
          </section>

          <OrderAudit id={detail.id} />
        </>
      )}
    </div>
  );
}
