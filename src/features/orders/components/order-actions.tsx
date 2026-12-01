"use client";

import { formatExpiry } from "@/features/inventory/lib/inventory-table-formatters";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { ApiError } from "@/shared/lib/api/api-error";

import { getOrderDetails, shipOrder, cancelOrder, reallocateOrder } from "../api/orders-api";

import type { OrderDetail } from "../schemas/orders-schema";

type Action = "ship" | "cancel" | "reallocate";

type Props = {
  id: string;
  number: string;
  onCompleted: (message: string) => void;
};

const inputClass =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink";

const titles: Record<Action, string> = {
  ship: "ثبت ارسال فیزیکی",
  cancel: "لغو سفارش",
  reallocate: "تخصیص مجدد موجودی",
};

const statuses = {
  pending: "در انتظار ارسال",
  shipped: "ارسال‌شده",
  cancelled: "لغوشده",
};

const numbers = new Intl.NumberFormat("fa-IR");

export function OrderActions({ id, number, onCompleted }: Props) {
  const [action, setAction] = useState<Action | null>(null);

  const [tracking, setTracking] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");

  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);

  const [reviewNeeded, setReviewNeeded] = useState(false);

  const [preview, setPreview] = useState<OrderDetail | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [serverStatus, setServerStatus] = useState<OrderDetail["status"] | null>(null);

  const inFlight = useRef(false);

  const reviewKey = `order-packing-review:${id}`;

  /*
   * Preserve the packing-review warning
   * during page refreshes in this browser tab.
   */

  useEffect(() => {
    setReviewNeeded(sessionStorage.getItem(reviewKey) === "1");
  }, [reviewKey]);

  /*
   * Before shipping, load current order details.
   *
   * The manager must review actual items
   * and committed inventory allocations.
   */

  useEffect(() => {
    if (action !== "ship") {
      setPreview(null);
      setPreviewError(null);
      return;
    }

    const controller = new AbortController();

    setPreview(null);
    setPreviewError(null);
    setPreviewLoading(true);

    void getOrderDetails(id, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;

        setPreview(result);
        setServerStatus(result.status);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;

        setPreviewError(
          cause instanceof ApiError ? cause.message : "دریافت اطلاعات بسته‌بندی انجام نشد.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setPreviewLoading(false);
        }
      });

    return () => controller.abort();
  }, [action, id]);

  function selectAction(next: Action) {
    if (busy || uncertain || inFlight.current) return;

    if (serverStatus && serverStatus !== "pending") {
      setError("وضعیت سفارش در سرور تغییر کرده است. صفحه را تازه‌سازی کن.");
      return;
    }

    setAction(next);
    setError(null);
    setConfirmed(false);
  }

  async function refreshStatusAfterConflict() {
    try {
      const latest = await getOrderDetails(id);

      setServerStatus(latest.status);

      if (action === "ship") {
        setPreview(latest);
      }
    } catch {
      // Keep the original mutation error visible.
      // The user can refresh the order page manually.
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!action || busy || uncertain || inFlight.current) {
      return;
    }

    if (serverStatus && serverStatus !== "pending") {
      setError("سفارش دیگر در وضعیت انتظار ارسال نیست.");
      return;
    }

    if (action === "ship") {
      if (reviewNeeded) {
        setError("ابتدا بازبینی بسته‌بندی را تأیید کن.");
        return;
      }

      if (!preview || preview.status !== "pending") {
        setError("ابتدا اطلاعات به‌روز سفارش را دریافت و بررسی کن.");
        return;
      }

      if (!confirmed) {
        setError("تأیید خروج فیزیکی کالا الزامی است.");
        return;
      }
    }

    if (action !== "ship" && !reason.trim()) {
      setError("ثبت دلیل عملیات الزامی است.");
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError(null);

    try {
      if (action === "ship") {
        const result = await shipOrder(id, {
          ...(tracking.trim() ? { tracking: tracking.trim() } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        });

        sessionStorage.removeItem(reviewKey);

        onCompleted(
          result.replayed
            ? "سفارش قبلاً ارسال شده بود. اطلاعات ثبت‌شده از سرور بازخوانی می‌شود."
            : "ارسال فیزیکی سفارش با موفقیت ثبت شد.",
        );
      }

      if (action === "cancel") {
        const result = await cancelOrder(id, {
          reason: reason.trim(),
        });

        sessionStorage.removeItem(reviewKey);

        onCompleted(
          result.replayed
            ? "سفارش قبلاً لغو شده بود و دلیل قبلی حفظ شده است."
            : "سفارش لغو شد و تعهد موجودی آزاد شد.",
        );
      }

      if (action === "reallocate") {
        const result = await reallocateOrder(id, {
          reason: reason.trim(),
        });

        if (result.requires_physical_packing_review) {
          sessionStorage.setItem(reviewKey, "1");
          setReviewNeeded(true);
        }

        onCompleted("تخصیص مجدد انجام شد. سری‌های جدید را با بسته‌بندی واقعی بررسی کن.");
      }

      setAction(null);
      setTracking("");
      setNote("");
      setReason("");
      setConfirmed(false);
    } catch (cause: unknown) {
      if (cause instanceof ApiError) {
        if (cause.status === null) {
          setUncertain(true);

          setError(
            action === "reallocate"
              ? "نتیجه تخصیص مجدد مشخص نیست. پیش از هر درخواست جدید، جزئیات و تاریخچه سفارش را بررسی کن."
              : "نتیجه عملیات مشخص نیست. ابتدا وضعیت سفارش را از سرور بررسی کن.",
          );
        } else if (cause.status === 409 && cause.code === "REALLOCATION_REQUIRED") {
          setError(
            "سری تخصیص‌یافته دیگر قابل ارسال نیست. ابتدا تخصیص مجدد انجام بده و سپس بسته‌بندی واقعی را بازبینی کن.",
          );
        } else if (cause.status === 409 && cause.code === "INSUFFICIENT_STOCK") {
          setError("برای تخصیص مجدد، موجودی قابل‌فروش کافی وجود ندارد. موجودی سری‌ها را بررسی کن.");
        } else if (cause.status === 409 && cause.code === "RETRY") {
          setError(
            "هم‌زمان تغییر دیگری روی سفارش انجام شده است. وضعیت سفارش را بررسی کن؛ عملیات خودکار تکرار نمی‌شود.",
          );
        } else if (cause.status === 409) {
          setError(`${cause.message} — وضعیت سفارش و تخصیص‌های انبار را دوباره بررسی کن.`);
        } else {
          setError(cause.message);
        }

        if (cause.status === 409) {
          await refreshStatusAfterConflict();
        }
      } else {
        setUncertain(true);

        setError("نتیجه درخواست نامشخص است. بدون بررسی وضعیت سفارش، عملیات را تکرار نکن.");
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <h2 className="text-lg font-bold text-ink">عملیات سفارش</h2>

      {serverStatus && serverStatus !== "pending" && (
        <div role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          وضعیت فعلی سرور: {statuses[serverStatus]}. برای مشاهده اطلاعات تازه، صفحه سفارش را دوباره
          بارگذاری کن.
        </div>
      )}

      {reviewNeeded && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm leading-7 text-amber-900">
            تخصیص سری‌های انبار تغییر کرده است. پیش از ارسال، اقلام و سری‌ها را با بسته‌بندی واقعی
            مطابقت بده.
          </p>

          <button
            type="button"
            disabled={busy || uncertain}
            onClick={() => {
              sessionStorage.removeItem(reviewKey);
              setReviewNeeded(false);
              setError(null);
            }}
            className="mt-3 min-h-10 rounded-xl border border-amber-400 px-4 text-sm text-amber-900 disabled:opacity-40"
          >
            بازبینی بسته‌بندی انجام شد
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={
            busy ||
            uncertain ||
            reviewNeeded ||
            (serverStatus !== null && serverStatus !== "pending")
          }
          onClick={() => selectAction("ship")}
          className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white disabled:opacity-40"
        >
          ثبت ارسال
        </button>

        <button
          type="button"
          disabled={busy || uncertain || (serverStatus !== null && serverStatus !== "pending")}
          onClick={() => selectAction("reallocate")}
          className="min-h-11 rounded-xl border border-border px-4 text-sm disabled:opacity-40"
        >
          تخصیص مجدد
        </button>

        <button
          type="button"
          disabled={busy || uncertain || (serverStatus !== null && serverStatus !== "pending")}
          onClick={() => selectAction("cancel")}
          className="min-h-11 rounded-xl border border-red-300 px-4 text-sm text-red-700 disabled:opacity-40"
        >
          لغو سفارش
        </button>
      </div>

      {action && (
        <form
          onSubmit={submit}
          className="mt-5 space-y-4 rounded-xl border border-border bg-canvas p-4"
        >
          <div>
            <h3 className="font-bold text-ink">{titles[action]}</h3>

            <p className="mt-2 text-sm text-muted">شماره سفارش: {number}</p>
          </div>

          {action === "ship" && (
            <>
              <div className="rounded-xl border border-border bg-surface p-4">
                <h4 className="font-bold text-ink">بررسی اقلام و سری‌های بسته‌بندی</h4>

                {previewLoading && (
                  <p className="mt-3 text-sm text-muted">در حال دریافت اطلاعات به‌روز...</p>
                )}

                {previewError && (
                  <p role="alert" className="mt-3 text-sm text-red-700">
                    {previewError}
                  </p>
                )}

                {preview && (
                  <div className="mt-3 space-y-4">
                    {preview.items.map((item) => {
                      const lots = preview.allocations.filter(
                        (allocation) =>
                          allocation.variant_id === item.variant_id &&
                          allocation.state === "committed",
                      );

                      return (
                        <div key={item.variant_id} className="border-t border-border pt-3 text-sm">
                          <p className="font-semibold text-ink">{item.name}</p>

                          <p className="mt-1 text-muted">تعداد: {numbers.format(item.quantity)}</p>

                          <p className="mt-1 text-muted">SKU: {item.sku}</p>

                          {lots.length === 0 ? (
                            <p className="mt-2 text-amber-700">
                              تخصیص جاری برای این قلم نمایش داده نشد.
                            </p>
                          ) : (
                            <div className="mt-2 space-y-2">
                              {lots.map((lot) => (
                                <p
                                  key={lot.id}
                                  className="rounded-lg bg-canvas p-2 text-xs leading-6"
                                >
                                  سری: {lot.batch_code}
                                  {" | "}
                                  تعداد: {numbers.format(lot.quantity)}
                                  {" | "}
                                  انقضا: {formatExpiry(lot.expires_on)}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="block space-y-2">
                <span className="text-sm text-ink">کد رهگیری (اختیاری)</span>

                <input
                  value={tracking}
                  maxLength={200}
                  onChange={(event) => setTracking(event.target.value)}
                  className={inputClass}
                  placeholder="کد رهگیری"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-sm text-ink">توضیح ارسال (اختیاری)</span>

                <textarea
                  value={note}
                  maxLength={1000}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  className={inputClass}
                />
              </label>

              <label className="flex items-start gap-3 text-sm leading-7">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  className="mt-2"
                />

                <span>
                  اقلام و سری‌های بالا را بررسی کردم و تأیید می‌کنم کالاها واقعاً از انبار خارج و
                  ارسال شده‌اند.
                </span>
              </label>
            </>
          )}

          {action !== "ship" && (
            <label className="block space-y-2">
              <span className="text-sm text-ink">
                دلیل {action === "cancel" ? "لغو سفارش" : "تخصیص مجدد"}
              </span>

              <textarea
                required
                value={reason}
                maxLength={1000}
                onChange={(event) => setReason(event.target.value)}
                rows={3}
                className={inputClass}
                placeholder="دلیل عملیات را بنویس..."
              />
            </label>
          )}

          {action === "reallocate" && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm leading-7 text-amber-900">
              انتخاب سری‌ها توسط بک‌اند انجام می‌شود. پس از تخصیص مجدد، بازبینی بسته‌بندی واقعی
              الزامی است.
            </p>
          )}

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm leading-7 text-red-800">
              <p>{error}</p>

              {uncertain && (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-3 underline"
                >
                  بازخوانی وضعیت و تاریخچه سفارش
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={
                busy ||
                uncertain ||
                (serverStatus !== null && serverStatus !== "pending") ||
                (action === "ship" &&
                  (!confirmed ||
                    reviewNeeded ||
                    previewLoading ||
                    !preview ||
                    preview.status !== "pending"))
              }
              className="min-h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white disabled:opacity-40"
            >
              {busy ? "در حال ثبت..." : `تأیید ${titles[action]}`}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setAction(null);
                setError(null);
              }}
              className="min-h-11 rounded-xl border border-border px-5 text-sm"
            >
              انصراف
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
