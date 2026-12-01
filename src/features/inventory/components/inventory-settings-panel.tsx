"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { ApiError } from "@/shared/lib/api/api-error";

import { getInventorySettings, updateInventorySettings } from "../api/inventory-settings-api";

import type { InventorySettings } from "../schemas/inventory-settings-schema";

import { useUnsavedNavigation } from "@/features/admin-shell/hooks/use-unsaved-navigation";

/*
 * ==================================================
 * 01. PROPS
 * ==================================================
 */

type Props = {
  onSaved?: () => void;
};

/*
 * ==================================================
 * 02. HELPERS
 * ==================================================
 */

function normalizeDigits(value: string): string {
  return value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

function parseInteger(value: string, min: number, max: number): number | null {
  const normalized = normalizeDigits(value);

  if (!/^[0-9]+$/.test(normalized)) {
    return null;
  }

  const number = Number(normalized);

  if (!Number.isSafeInteger(number) || number < min || number > max) {
    return null;
  }

  return number;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "نشست مدیریت معتبر نیست. دوباره وارد پنل شوید.";
    }

    return error.message;
  }

  return "ارتباط با سرور برقرار نشد.";
}

function isUncertainResult(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return true;
  }

  return (
    error.status === null ||
    error.status === 408 ||
    error.status === 429 ||
    error.status >= 500 ||
    error.code === "RETRY" ||
    error.code === "INVALID_RESPONSE"
  );
}

/*
 * ==================================================
 * 03. INPUT STYLES
 * ==================================================
 */

const inputClass =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:border-brand";

/*
 * ==================================================
 * 04. SETTINGS PANEL
 * ==================================================
 */

export function InventorySettingsPanel({ onSaved }: Props) {
  /*
   * ================================================
   * 05. REMOTE SETTINGS
   * ================================================
   */

  const [current, setCurrent] = useState<InventorySettings | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshVersion, setRefreshVersion] = useState(0);

  /*
   * ================================================
   * 06. FORM VALUES
   * ================================================
   */

  const [expiryDays, setExpiryDays] = useState("");

  const [reservationMinutes, setReservationMinutes] = useState("");

  /*
   * ================================================
   * 07. MUTATION STATE
   * ================================================
   */

  const [saving, setSaving] = useState(false);

  const [uncertain, setUncertain] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(null);

  const mutationLock = useRef(false);

  /*
   * ================================================
   * 08. LOAD SETTINGS
   * ================================================
   *
   * Refreshing after an uncertain PUT retrieves
   * the current authoritative values.
   *
   * It does not retry the previous mutation.
   */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    setLoading(true);
    setError(null);

    void getInventorySettings(controller.signal).then(
      (data) => {
        if (!active || controller.signal.aborted) {
          return;
        }

        setCurrent(data);

        setExpiryDays(String(data.expiry_warning_days));

        setReservationMinutes(String(data.reservation_minutes));

        setUncertain(false);
        setLoading(false);
      },
      (cause: unknown) => {
        if (!active || controller.signal.aborted) {
          return;
        }

        setError(getErrorMessage(cause));

        setLoading(false);
      },
    );

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshVersion]);

  /*
   * ================================================
   * 09. DERIVED FORM STATE
   * ================================================
   */

  const expiryValue = parseInteger(expiryDays, 0, 730);

  const reservationValue = parseInteger(reservationMinutes, 5, 60);

  const changed =
    current !== null &&
    expiryValue !== null &&
    reservationValue !== null &&
    (expiryValue !== current.expiry_warning_days ||
      reservationValue !== current.reservation_minutes);

  const disabled = loading || saving || uncertain || !current;

  /**
   * Compare the actual editable input text
   * with the server-loaded starting values.
   *
   * Invalid input is also a local change.
   * Saving/reloading continues through the
   * existing server-authoritative code.
   */
  const dirty =
    current !== null &&
    (expiryDays !== String(current.expiry_warning_days) ||
      reservationMinutes !== String(current.reservation_minutes));

  const { dialog: unsavedDialog } = useUnsavedNavigation(dirty);

  /*
   * ================================================
   * 10. RELOAD FROM SERVER
   * ================================================
   */

  function reloadSettings() {
    if (mutationLock.current) {
      return;
    }

    setNotice(null);

    setRefreshVersion((value) => value + 1);
  }

  /*
   * ================================================
   * 11. SUBMIT SETTINGS
   * ================================================
   *
   * Always GET fresh settings before PUT.
   *
   * Preserve current store_name and store_phone.
   *
   * No optimistic local update.
   */

  async function submitSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (mutationLock.current || disabled || !current) {
      return;
    }

    setError(null);
    setNotice(null);

    /*
     * ----------------------------------------------
     * 11.1. VALIDATE INPUTS
     * ----------------------------------------------
     */

    if (expiryValue === null) {
      setError("روزهای هشدار انقضا باید عدد صحیح بین صفر تا ۷۳۰ باشد.");

      return;
    }

    if (reservationValue === null) {
      setError("مدت رزرو باید عدد صحیح بین ۵ تا ۶۰ دقیقه باشد.");

      return;
    }

    if (!changed) {
      setError("تغییری در تنظیمات ایجاد نشده است.");

      return;
    }

    /*
     * ----------------------------------------------
     * 11.2. LOCK SUBMISSION
     * ----------------------------------------------
     */

    mutationLock.current = true;

    setSaving(true);

    let putStarted = false;

    try {
      /*
       * --------------------------------------------
       * 11.3. FETCH LATEST SETTINGS
       * --------------------------------------------
       */

      const latest = await getInventorySettings();

      /*
       * --------------------------------------------
       * 11.4. DETECT STALE INVENTORY VALUES
       * --------------------------------------------
       *
       * The backend has no version precondition.
       *
       * This check reduces accidental overwrites,
       * but cannot eliminate a race between
       * this GET and the following PUT.
       */

      if (
        latest.expiry_warning_days !== current.expiry_warning_days ||
        latest.reservation_minutes !== current.reservation_minutes
      ) {
        setError("تنظیمات انبار در سرور تغییر کرده‌اند. ابتدا نسخه جدید را بررسی کنید.");

        setRefreshVersion((value) => value + 1);

        return;
      }

      /*
       * --------------------------------------------
       * 11.5. SEND ALL FOUR FIELDS
       * --------------------------------------------
       */

      const payload = {
        ...latest,

        expiry_warning_days: expiryValue,

        reservation_minutes: reservationValue,
      };

      putStarted = true;

      const saved = await updateInventorySettings(payload);

      /*
       * --------------------------------------------
       * 11.6. CONFIRMED SUCCESS
       * --------------------------------------------
       */

      setCurrent(saved);

      setExpiryDays(String(saved.expiry_warning_days));

      setReservationMinutes(String(saved.reservation_minutes));

      setNotice("تنظیمات انبار ذخیره شدند. اطلاعات جدید از سرور بازخوانی می‌شوند.");

      onSaved?.();

      setRefreshVersion((value) => value + 1);
    } catch (cause) {
      /*
       * --------------------------------------------
       * 11.7. UNCERTAIN PUT RESULT
       * --------------------------------------------
       */

      if (putStarted && isUncertainResult(cause)) {
        setUncertain(true);

        setError(
          "نتیجه ذخیره تنظیمات مشخص نیست. درخواست دوباره ارسال نمی‌شود. ابتدا تنظیمات فعلی را از سرور بازخوانی و بررسی کنید.",
        );
      } else {
        setError(getErrorMessage(cause));
      }
    } finally {
      mutationLock.current = false;
      setSaving(false);
    }
  }

  /*
   * ================================================
   * 12. RENDER
   * ================================================
   */

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">تنظیمات انبار</h1>

          <p className="mt-2 text-sm leading-7 text-muted">
            مدیریت آستانه هشدار انقضا و مدت رزرو موقت کالا در فرایند خرید.
          </p>
        </div>

        <button
          type="button"
          onClick={reloadSettings}
          disabled={loading || saving}
          className="min-h-11 rounded-xl border border-border px-4 text-sm font-medium text-ink disabled:opacity-50"
        >
          بازخوانی تنظیمات
        </button>
      </header>

      {loading && (
        <p role="status" className="mt-5 text-sm text-muted">
          در حال دریافت تنظیمات واقعی...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
        >
          {error}
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-7 text-green-800"
        >
          {notice}
        </p>
      )}

      {uncertain && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm leading-7 text-amber-900">
            ذخیره مجدد مسدود است. برای تعیین نتیجه درخواست قبلی، ابتدا «بازخوانی تنظیمات» را بزنید.
          </p>
        </div>
      )}

      {current && (
        <form onSubmit={(event) => void submitSettings(event)} className="mt-6 space-y-5">
          <fieldset disabled={disabled} className="grid gap-4 sm:grid-cols-2">
            {/*
             * ======================================
             * 13. EXPIRY WARNING DAYS
             * ======================================
             */}

            <label className="block space-y-2">
              <span className="block text-sm font-semibold text-ink">آستانه هشدار انقضا (روز)</span>

              <input
                required
                inputMode="numeric"
                value={expiryDays}
                onChange={(event) => setExpiryDays(event.target.value)}
                placeholder="مثلاً ۳۰"
                className={inputClass}
              />

              <span className="block text-xs leading-6 text-muted">
                عدد صحیح بین صفر تا ۷۳۰ روز. مقدار صفر یعنی هشدار برای سری‌هایی که امروز منقضی
                می‌شوند.
              </span>
            </label>

            {/*
             * ======================================
             * 14. RESERVATION MINUTES
             * ======================================
             */}

            <label className="block space-y-2">
              <span className="block text-sm font-semibold text-ink">
                مدت رزرو موقت کالا (دقیقه)
              </span>

              <input
                required
                inputMode="numeric"
                value={reservationMinutes}
                onChange={(event) => setReservationMinutes(event.target.value)}
                placeholder="مثلاً ۱۵"
                className={inputClass}
              />

              <span className="block text-xs leading-6 text-muted">
                عدد صحیح بین ۵ تا ۶۰ دقیقه. این مقدار برای رزروهای جدید استفاده می‌شود.
              </span>
            </label>
          </fieldset>

          {/*
           * ========================================
           * 15. CURRENT STORE DATA
           * ========================================
           */}

          <div className="rounded-xl bg-canvas p-4 text-sm leading-7 text-muted">
            <p>
              فروشگاه: <strong className="text-ink">{current.store_name}</strong>
            </p>

            <p className="mt-2">
              شماره تماس فعلی:{" "}
              <span dir="ltr" className="inline-block text-ink">
                {current.store_phone}
              </span>
            </p>

            <p className="mt-3 text-xs">
              این دو مقدار در این فرم ویرایش نمی‌شوند و هنگام ذخیره از جدیدترین تنظیمات سرور حفظ
              خواهند شد.
            </p>
          </div>

          {/*
           * ========================================
           * 16. SUBMIT
           * ========================================
           */}

          <button
            type="submit"
            disabled={disabled || !changed}
            className="min-h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "در حال ذخیره..." : "ذخیره تنظیمات انبار"}
          </button>

          <p className="text-xs leading-7 text-muted">
            تغییر مدت رزرو، زمان پایان رزروهای قبلی را بازنویسی نمی‌کند.
          </p>
        </form>
      )}

      {unsavedDialog}
    </section>
  );
}
