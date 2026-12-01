"use client";

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  Trash2,
  X,
} from "lucide-react";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  deleteProduct,
} from "../api/products-api";

type Props = {
  productId: string;
  productName: string;
  disabled: boolean;
  hasUnsavedChanges: boolean;
  onSuccess: (
    result: "deleted" | "archived",
  ) => void;
};

export function ProductDeletePanel({
  productId,
  productName,
  disabled,
  hasUnsavedChanges,
  onSuccess,
}: Props) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const pending = useRef(false);

  /*
   * تأیید آگاهانه عملیات
   * بدون نیاز به تایپ نام محصول
   */
  const [confirmed, setConfirmed] =
    useState(false);

  const [reason, setReason] =
    useState("");

  const [error, setError] =
    useState<string | null>(null);

  const [busy, setBusy] =
    useState(false);

  /*
   * اگر نتیجه درخواست نامشخص باشد،
   * ارسال مجدد باید قفل بماند.
   */
  const [unknown, setUnknown] =
    useState(false);

  const cleanReason = reason.trim();

  const validReason =
    cleanReason.length >= 1 &&
    cleanReason.length <= 1000;

  const canSubmit =
    !disabled &&
    !busy &&
    !unknown &&
    confirmed &&
    validReason;

  function openDialog() {
    if (
      disabled ||
      unknown ||
      pending.current
    ) {
      return;
    }

    /*
     * حفظ هشدار تغییرات ذخیره‌نشده
     */
    if (
      hasUnsavedChanges &&
      !window.confirm(
        "تغییرات فرم ذخیره نشده‌اند. حذف یا آرشیو ممکن است باعث از دست رفتن این تغییرات شود. ادامه می‌دهید؟",
      )
    ) {
      return;
    }

    /*
     * هر بار پنجره باز شود،
     * تأیید قبلی باید پاک شود.
     */
    setConfirmed(false);

    setReason("");

    setError(null);

    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (
      busy ||
      pending.current
    ) {
      return;
    }

    dialogRef.current?.close();
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    /*
     * جلوگیری از ارسال بدون تأیید،
     * ارسال تکراری یا ارسال در وضعیت
     * نامشخص.
     */
    if (
      pending.current ||
      disabled ||
      unknown ||
      !confirmed
    ) {
      return;
    }

    if (!validReason) {
      setError(
        "دلیل حذف یا آرشیو باید بین ۱ تا ۱۰۰۰ کاراکتر باشد.",
      );

      return;
    }

    pending.current = true;

    setBusy(true);

    setError(null);

    try {
      /*
       * فقط دلیل به API ارسال می‌شود.
       * چک‌باکس مخصوص تأیید رابط کاربری است.
       */
      const result = await deleteProduct(
        productId,
        cleanReason,
      );

      dialogRef.current?.close();

      /*
       * نتیجه واقعی عملیات
       * توسط بک‌اند مشخص می‌شود.
       */
      onSuccess(
        result.deleted
          ? "deleted"
          : "archived",
      );
    } catch (cause) {
      if (
        cause instanceof ApiError &&
        cause.status === 401
      ) {
        window.location.replace(
          "/login",
        );

        return;
      }

      /*
       * در خطاهای شبکه یا سرور،
       * ممکن است عملیات انجام شده باشد،
       * اما پاسخ به مرورگر نرسیده باشد.
       */
      const uncertain =
        !(cause instanceof ApiError) ||
        cause.status === null ||
        cause.status >= 500;

      if (uncertain) {
        setUnknown(true);

        setError(
          "نتیجه عملیات مشخص نیست. درخواست را تکرار نکنید؛ ابتدا وضعیت محصول را در فهرست بررسی کنید.",
        );
      } else {
        setError(
          cause instanceof ApiError &&
            cause.status === 404
            ? "این محصول دیگر موجود نیست."
            : "عملیات پذیرفته نشد. اطلاعات و وضعیت محصول را بررسی کنید.",
        );
      }
    } finally {
      pending.current = false;

      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-red-200 bg-red-50/40 p-5 sm:p-6">
      <h2 className="font-bold text-red-800">
        عملیات حساس
      </h2>

      <p className="text-sm leading-7 text-muted">
        درخواست حذف ممکن است بر اساس
        وابستگی‌های محصول به آرشیو تبدیل
        شود. نتیجه واقعی را سرور مشخص
        می‌کند.
      </p>

      <button
        type="button"
        disabled={
          disabled ||
          unknown ||
          busy
        }
        onClick={openDialog}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Trash2
          size={18}
          aria-hidden="true"
        />

        حذف یا آرشیو محصول
      </button>

      {unknown && (
        <p
          role="alert"
          className="text-sm leading-7 text-red-800"
        >
          وضعیت آخرین درخواست نامشخص
          است؛ ابتدا نتیجه را بررسی کنید.
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-product-title"
        aria-describedby="delete-product-warning"
        onCancel={(event) => {
          if (
            busy ||
            pending.current
          ) {
            event.preventDefault();
          }
        }}
        className="m-auto max-h-[90dvh] w-[min(94vw,540px)] overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-xl backdrop:bg-black/60 sm:p-6"
      >
        <form
          onSubmit={submit}
          className="space-y-5"
        >
          {/* عنوان پنجره */}

          <div className="flex items-start justify-between gap-3">
            <h3
              id="delete-product-title"
              className="pt-2 text-base font-bold text-red-800"
            >
              تأیید حذف یا آرشیو
            </h3>

            <button
              type="button"
              disabled={busy}
              aria-label="بستن"
              onClick={closeDialog}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
            >
              <X
                size={18}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* توضیح عملیات */}

          <p
            id="delete-product-warning"
            className="text-sm leading-7 text-muted"
          >
            شما در حال درخواست حذف این
            محصول هستید. در صورت وجود
            وابستگی، ممکن است محصول به‌جای
            حذف دائمی آرشیو شود.
          </p>

          {/* نمایش نام محصول بدون ورودی متنی */}

          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">
              محصول انتخاب‌شده
            </p>

            <div className="rounded-xl border border-border bg-canvas p-4">
              <p className="break-words text-sm font-bold leading-7 text-ink [overflow-wrap:anywhere]">
                {productName}
              </p>
            </div>
          </div>

          {/* دلیل حذف یا آرشیو */}

          <div className="space-y-2">
            <label
              htmlFor="delete-product-reason"
              className="block text-sm font-semibold text-ink"
            >
              دلیل حذف یا آرشیو
              <span
                className="mr-1 text-red-700"
                aria-hidden="true"
              >
                *
              </span>
            </label>

            <textarea
              id="delete-product-reason"
              rows={3}
              maxLength={1000}
              required
              disabled={
                busy ||
                unknown ||
                disabled
              }
              value={reason}
              placeholder="دلیل انجام این عملیات را بنویسید..."
              onChange={(event) =>
                setReason(
                  event.target.value,
                )
              }
              className="min-h-28 w-full resize-y rounded-xl border border-border bg-surface p-3 text-sm leading-7 text-ink outline-none transition-colors focus:border-brand focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
            />

            <p className="text-xs leading-6 text-muted">
              دلیل باید بین ۱ تا ۱۰۰۰
              کاراکتر باشد.
            </p>
          </div>

          {/* تأیید آگاهانه با چک‌باکس */}

          <label
            htmlFor="delete-product-confirm"
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-900"
          >
            <input
              id="delete-product-confirm"
              type="checkbox"
              checked={confirmed}
              disabled={
                busy ||
                unknown ||
                disabled
              }
              onChange={(event) =>
                setConfirmed(
                  event.target.checked,
                )
              }
              className="mt-1 size-5 shrink-0 cursor-pointer accent-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed"
            />

            <span>
              <span className="font-semibold">
                تأیید می‌کنم
              </span>
              {" "}
              که قصد دارم عملیات حذف یا
              آرشیو محصول نمایش‌داده‌شده
              را انجام دهم و از نتیجه
              احتمالی آن آگاه هستم.
            </span>
          </label>

          {/* خطا */}

          {error && (
            <p
              role="alert"
              className="text-sm leading-7 text-red-700"
            >
              {error}
            </p>
          )}

          {/* دکمه‌های عملیات */}

          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-red-700 px-5 text-sm font-bold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {busy
                ? "در حال بررسی..."
                : "تأیید حذف یا آرشیو"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={closeDialog}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-border px-5 text-sm font-semibold text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50 sm:w-auto"
            >
              انصراف
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}