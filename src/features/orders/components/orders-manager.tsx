"use client";
import { PersianAdminDatePicker } from "@/features/inventory/components/inventory-parts/persian-admin-date-picker";

import { useEffect, useMemo, useState, type FormEvent } from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { ApiError } from "@/shared/lib/api/api-error";
import { getOrders } from "../api/orders-api";

import { ordersFilterSchema, type OrdersFilter, type OrdersPage } from "../schemas/orders-schema";

const inputClass =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink";

const statuses = {
  pending: "در انتظار ارسال",
  shipped: "ارسال‌شده",
  cancelled: "لغوشده",
};

const numbers = new Intl.NumberFormat("fa-IR");

const dates = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  dateStyle: "medium",
  timeStyle: "short",
});

const allowedParams = new Set([
  "page",
  "limit",
  "sort",
  "status",
  "q",
  "created_from",
  "created_to",
]);

type LoadState = {
  key: string;
  loading: boolean;
  result: OrdersPage | null;
  error: string | null;
};

function readFilters(query: string): OrdersFilter | null {
  const params = new URLSearchParams(query);

  for (const key of params.keys()) {
    if (!allowedParams.has(key) || params.getAll(key).length !== 1) {
      return null;
    }
  }

  const parsed = ordersFilterSchema.safeParse({
    page: Number(params.get("page") ?? 1),
    limit: Number(params.get("limit") ?? 20),
    sort: params.get("sort") ?? "newest",
    status: params.get("status") ?? undefined,
    q: params.get("q") ?? undefined,
    created_from: params.get("created_from") ?? undefined,
    created_to: params.get("created_to") ?? undefined,
  });

  return parsed.success ? parsed.data : null;
}

export function OrdersManager() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const query = searchParams.toString();
  const filters = useMemo(() => readFilters(query), [query]);

  const [draft, setDraft] = useState({
    q: "",
    created_from: "",
    created_to: "",
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState<LoadState | null>(null);

  const requestKey = `${query}|${reload}`;

  useEffect(() => {
    const params = new URLSearchParams(query);

    setDraft({
      q: params.get("q") ?? "",
      created_from: params.get("created_from") ?? "",
      created_to: params.get("created_to") ?? "",
    });

    setFormError(null);
  }, [query]);

  useEffect(() => {
    if (!filters) return;

    const controller = new AbortController();
    let active = true;

    setState({
      key: requestKey,
      loading: true,
      result: null,
      error: null,
    });

    void getOrders(filters, controller.signal)
      .then((result) => {
        if (!active) return;

        setState({
          key: requestKey,
          loading: false,
          result,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;

        setState({
          key: requestKey,
          loading: false,
          result: null,
          error: error instanceof ApiError ? error.message : "دریافت سفارش‌ها انجام نشد.",
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, requestKey]);

  function updateQuery(changes: Record<string, string | null>) {
    const params = new URLSearchParams(query);

    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }

    if (!("page" in changes)) {
      params.delete("page");
    }

    const next = params.toString();

    router.push(next ? `/orders?${next}` : "/orders", { scroll: false });
  }

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (draft.created_from && draft.created_to && draft.created_from > draft.created_to) {
      setFormError("تاریخ پایان نباید قبل از تاریخ شروع باشد.");
      return;
    }

    setFormError(null);

    updateQuery({
      q: draft.q.trim() || null,
      created_from: draft.created_from || null,
      created_to: draft.created_to || null,
    });
  }

  if (!filters) {
    return (
      <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-800">پارامترهای آدرس سفارش‌ها معتبر نیستند.</p>
        <Link href="/orders" className="mt-3 inline-block text-sm underline">
          بازگشت به فهرست سفارش‌ها
        </Link>
      </section>
    );
  }

  const current = state?.key === requestKey ? state : null;

  const loading = !current || current.loading;
  const result = current?.result;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink">مدیریت سفارش‌ها</h1>
            <p className="mt-2 text-sm text-muted">مشاهده و پیگیری سفارش‌های فروشگاه</p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => setReload((v) => v + 1)}
            className="min-h-11 rounded-xl bg-brand px-5 text-sm text-white disabled:opacity-50"
          >
            {loading ? "در حال دریافت..." : "تازه‌سازی"}
          </button>
        </div>
      </header>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <h2 className="font-bold text-ink">فیلترهای سفارش</h2>

        <form onSubmit={applySearch} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-2">
            <span className="text-sm text-muted">جست‌وجو</span>
            <input
              value={draft.q}
              maxLength={200}
              placeholder="شماره سفارش، نام یا تلفن"
              onChange={(e) =>
                setDraft((v) => ({
                  ...v,
                  q: e.target.value,
                }))
              }
              className={inputClass}
            />
          </label>

          <div className="space-y-2">
            <span className="block text-sm text-muted">از تاریخ (شمسی)</span>

            <PersianAdminDatePicker
              label="شروع بازه سفارش‌ها"
              value={draft.created_from}
              onChange={(day) =>
                setDraft((v) => ({
                  ...v,
                  created_from: day,
                }))
              }
            />

            {draft.created_from && (
              <button
                type="button"
                onClick={() =>
                  setDraft((v) => ({
                    ...v,
                    created_from: "",
                  }))
                }
                className="text-xs text-red-700"
              >
                پاک‌کردن تاریخ شروع
              </button>
            )}
          </div>

          <div className="space-y-2">
            <span className="block text-sm text-muted">تا تاریخ (شمسی)</span>

            <PersianAdminDatePicker
              label="پایان بازه سفارش‌ها"
              value={draft.created_to}
              onChange={(day) =>
                setDraft((v) => ({
                  ...v,
                  created_to: day,
                }))
              }
            />

            {draft.created_to && (
              <button
                type="button"
                onClick={() =>
                  setDraft((v) => ({
                    ...v,
                    created_to: "",
                  }))
                }
                className="text-xs text-red-700"
              >
                پاک‌کردن تاریخ پایان
              </button>
            )}
          </div>

          <button
            type="submit"
            className="min-h-11 self-end rounded-xl bg-brand px-5 text-sm font-semibold text-white"
          >
            اعمال جست‌وجو
          </button>
        </form>

        {formError && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {formError}
          </p>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="space-y-2">
            <span className="text-sm text-muted">وضعیت</span>
            <select
              value={filters.status ?? "all"}
              onChange={(e) =>
                updateQuery({
                  status: e.target.value === "all" ? null : e.target.value,
                })
              }
              className={inputClass}
            >
              <option value="all">همه سفارش‌ها</option>
              <option value="pending">در انتظار ارسال</option>
              <option value="shipped">ارسال‌شده</option>
              <option value="cancelled">لغوشده</option>
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm text-muted">مرتب‌سازی</span>
            <select
              value={filters.sort}
              onChange={(e) => updateQuery({ sort: e.target.value })}
              className={inputClass}
            >
              <option value="newest">جدیدترین</option>
              <option value="oldest">قدیمی‌ترین</option>
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm text-muted">تعداد در صفحه</span>
            <select
              value={filters.limit}
              onChange={(e) => updateQuery({ limit: e.target.value })}
              className={inputClass}
            >
              <option value={10}>۱۰</option>
              <option value={20}>۲۰</option>
              <option value={50}>۵۰</option>
              <option value={100}>۱۰۰</option>
            </select>
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-ink">فهرست سفارش‌ها</h2>
          <span className="text-sm text-muted">
            {result ? `${numbers.format(result.total)} سفارش` : "در انتظار دریافت"}
          </span>
        </div>

        {loading && (
          <p role="status" className="py-8 text-center text-muted">
            در حال دریافت سفارش‌ها...
          </p>
        )}

        {current?.error && (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
            <p>{current.error}</p>
            <button
              type="button"
              onClick={() => setReload((v) => v + 1)}
              className="mt-3 text-sm underline"
            >
              تلاش مجدد
            </button>
          </div>
        )}

        {result?.items.length === 0 && (
          <p className="py-8 text-center text-sm text-muted">سفارشی مطابق فیلترها پیدا نشد.</p>
        )}

        {result && result.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-right text-sm">
              <thead className="border-b border-border text-muted">
                <tr>
                  <th className="p-3">شماره سفارش</th>
                  <th className="p-3">زمان ثبت</th>
                  <th className="p-3">گیرنده</th>
                  <th className="p-3">شماره خریدار</th>
                  <th className="p-3">مبلغ کالاها</th>
                  <th className="p-3">وضعیت</th>
                  <th className="p-3">کد رهگیری</th>
                  <th className="p-3">عملیات</th>
                </tr>
              </thead>

              <tbody>
                {result.items.map((order) => (
                  <tr key={order.id} className="border-b border-border last:border-0">
                    <td dir="ltr" className="p-3 text-right font-medium">
                      <Link
                        href={`/orders/${order.id}`}
                        className="text-brand underline underline-offset-4"
                      >
                        {order.number}
                      </Link>
                    </td>

                    <td className="p-3">{dates.format(new Date(order.created_at))}</td>

                    <td className="p-3">{order.recipient.full_name}</td>

                    <td dir="ltr" className="p-3 text-right">
                      {order.buyer_phone}
                    </td>

                    <td className="p-3">{numbers.format(BigInt(order.total_toman))} تومان</td>

                    <td className="p-3">{statuses[order.status]}</td>

                    <td className="p-3">{order.tracking ?? "ثبت نشده"}</td>

                    <td className="p-3">
                      <Link
                        href={`/orders/${order.id}`}
                        className="font-medium text-brand hover:underline"
                      >
                        مشاهده جزئیات
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-sm text-muted">
              {result.pages === 0
                ? "نتیجه‌ای وجود ندارد."
                : `صفحه ${numbers.format(result.page)} از ${numbers.format(result.pages)}`}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading || result.page <= 1}
                onClick={() =>
                  updateQuery({
                    page: String(result.page - 1),
                  })
                }
                className="min-h-10 rounded-xl border border-border px-4 disabled:opacity-40"
              >
                قبلی
              </button>

              <button
                type="button"
                disabled={loading || result.pages === 0 || result.page >= result.pages}
                onClick={() =>
                  updateQuery({
                    page: String(result.page + 1),
                  })
                }
                className="min-h-10 rounded-xl border border-border px-4 disabled:opacity-40"
              >
                بعدی
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
