"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  getInventorySettings,
  updateInventorySettings,
} from "@/features/inventory/api/inventory-settings-api";

import type { InventorySettings } from "@/features/inventory/schemas/inventory-settings-schema";

import { useUnsavedNavigation } from "@/features/admin-shell/hooks/use-unsaved-navigation";

/*
 * ==================================================
 * 01. HELPERS
 * ==================================================
 */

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
    (typeof error.status === "number" && error.status >= 500) ||
    error.code === "RETRY" ||
    error.code === "INVALID_RESPONSE"
  );
}

const inputClass = [
  "min-h-11 w-full rounded-xl",
  "border border-border bg-surface",
  "px-3 text-sm text-ink",
  "outline-none",
  "focus-visible:border-brand",
  "disabled:cursor-not-allowed",
  "disabled:opacity-60",
].join(" ");

/*
 * ==================================================
 * 02. STORE SETTINGS PANEL
 * ==================================================
 */

export function StoreSettingsPanel() {
  /*
   * ----------------------------------------------
   * 02.1. SERVER STATE
   * ----------------------------------------------
   */

  const [current, setCurrent] = useState<InventorySettings | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshVersion, setRefreshVersion] = useState(0);

  /*
   * ----------------------------------------------
   * 02.2. FORM STATE
   * ----------------------------------------------
   */

  const [storeName, setStoreName] = useState("");

  const [storePhone, setStorePhone] = useState("");

  /*
   * ----------------------------------------------
   * 02.3. MUTATION STATE
   * ----------------------------------------------
   */

  const [saving, setSaving] = useState(false);

  const [uncertain, setUncertain] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(null);

  const mutationLock = useRef(false);

  /*
   * ==================================================
   * 03. LOAD SETTINGS
   * ==================================================
   */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    setLoading(true);
    setCurrent(null);
    setError(null);
    setNotice(null);

    void getInventorySettings(controller.signal).then(
      (data) => {
        if (!active || controller.signal.aborted) {
          return;
        }

        setCurrent(data);

        setStoreName(data.store_name);

        setStorePhone(data.store_phone);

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
   * ==================================================
   * 04. DERIVED VALUES
   * ==================================================
   */

  const normalizedName = storeName.trim();

  const normalizedPhone = storePhone.trim();

  const nameIsValid = normalizedName.length >= 1 && normalizedName.length <= 100;

  const phoneIsValid = normalizedPhone.length >= 5 && normalizedPhone.length <= 30;

  const changed =
    current !== null &&
    (normalizedName !== current.store_name || normalizedPhone !== current.store_phone);

  /**
   * Protect even invalid or unsubmitted text
   * changes. Do not change existing validation,
   * server fetches, PUT or notification behavior.
   */
  const dirty =
    current !== null && (storeName !== current.store_name || storePhone !== current.store_phone);

  const { dialog: unsavedDialog } = useUnsavedNavigation(dirty);

  const disabled = loading || saving || uncertain || current === null;

  /*
   * ==================================================
   * 05. REFRESH SETTINGS
   * ==================================================
   */

  function reloadSettings() {
    if (mutationLock.current || saving || loading) {
      return;
    }

    setRefreshVersion((value) => value + 1);
  }

  /*
   * ==================================================
   * 06. SUBMIT STORE SETTINGS
   * ==================================================
   *
   * The backend accepts a complete PUT only.
   *
   * Inventory settings must be preserved:
   *
   * - expiry_warning_days
   * - reservation_minutes
   *
   * Never submit only the two store fields.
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
     * 06.1. VALIDATE STORE NAME
     * ----------------------------------------------
     */

    if (!nameIsValid) {
      setError("نام فروشگاه باید بین ۱ تا ۱۰۰ نویسه باشد.");

      return;
    }

    /*
     * ----------------------------------------------
     * 06.2. VALIDATE STORE PHONE
     * ----------------------------------------------
     */

    if (!phoneIsValid) {
      setError("شماره تماس فروشگاه باید بین ۵ تا ۳۰ نویسه باشد.");

      return;
    }

    /*
     * ----------------------------------------------
     * 06.3. CHECK CHANGES
     * ----------------------------------------------
     */

    if (!changed) {
      setNotice("تغییری در اطلاعات فروشگاه ایجاد نشده است.");

      return;
    }

    /*
     * ----------------------------------------------
     * 06.4. LOCK SUBMISSION
     * ----------------------------------------------
     */

    mutationLock.current = true;

    setSaving(true);

    let putStarted = false;

    try {
      /*
       * --------------------------------------------
       * 06.5. FETCH FRESH SETTINGS
       * --------------------------------------------
       */

      const latest = await getInventorySettings();

      /*
       * --------------------------------------------
       * 06.6. DETECT STORE DATA CHANGES
       * --------------------------------------------
       *
       * Prevent silently overwriting store data
       * that changed after opening the form.
       */

      if (latest.store_name !== current.store_name || latest.store_phone !== current.store_phone) {
        setError(
          "اطلاعات فروشگاه در سرور تغییر کرده‌اند. لطفاً ابتدا «بازخوانی اطلاعات» را بزنید و مقادیر جدید را بررسی کنید.",
        );

        return;
      }

      /*
       * --------------------------------------------
       * 06.7. PRESERVE INVENTORY SETTINGS
       * --------------------------------------------
       *
       * Use the latest server values for:
       *
       * - expiry_warning_days
       * - reservation_minutes
       *
       * Only modify:
       *
       * - store_name
       * - store_phone
       */

      const payload = {
        ...latest,

        store_name: normalizedName,

        store_phone: normalizedPhone,
      };

      /*
       * --------------------------------------------
       * 06.8. SAVE SETTINGS
       * --------------------------------------------
       */

      putStarted = true;

      const saved = await updateInventorySettings(payload);

      /*
       * --------------------------------------------
       * 06.9. CONFIRMED SUCCESS
       * --------------------------------------------
       */

      setCurrent(saved);

      setStoreName(saved.store_name);

      setStorePhone(saved.store_phone);

      setUncertain(false);

      setNotice("اطلاعات فروشگاه با موفقیت ذخیره شدند.");
    } catch (cause) {
      /*
       * --------------------------------------------
       * 06.10. UNCERTAIN RESULT
       * --------------------------------------------
       *
       * Do not blindly retry a PUT when its
       * outcome may already have been committed.
       */

      if (putStarted && isUncertainResult(cause)) {
        setUncertain(true);

        setError(
          "نتیجه ذخیره مشخص نیست. درخواست مجدداً ارسال نمی‌شود. ابتدا اطلاعات فعلی را از سرور بازخوانی و بررسی کنید.",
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
   * ==================================================
   * 07. RENDER
   * ==================================================
   */

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      {/* Header */}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">تنظیمات فروشگاه</h1>

          <p className="mt-2 text-sm leading-7 text-muted">
            مدیریت نام و شماره تماس عمومی فروشگاه.
          </p>
        </div>

        <button
          type="button"
          onClick={reloadSettings}
          disabled={loading || saving}
          className="min-h-11 rounded-xl border border-border px-4 text-sm font-medium text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "در حال دریافت..." : "بازخوانی اطلاعات"}
        </button>
      </header>

      {/* Loading */}

      {loading && (
        <p role="status" className="mt-5 text-sm text-muted">
          در حال دریافت اطلاعات فروشگاه...
        </p>
      )}

      {/* Error */}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
        >
          {error}
        </p>
      )}

      {/* Success */}

      {notice && (
        <p
          role="status"
          className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-7 text-green-800"
        >
          {notice}
        </p>
      )}

      {/* Uncertain mutation */}

      {uncertain && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm leading-7 text-amber-900">
            ذخیره مجدد موقتاً مسدود است. برای مشخص‌شدن نتیجه درخواست قبلی، ابتدا اطلاعات را از سرور
            بازخوانی کنید.
          </p>
        </div>
      )}

      {/* Store form */}

      {current && (
        <form
          onSubmit={(event) => void submitSettings(event)}
          noValidate
          className="mt-6 space-y-6"
        >
          <fieldset disabled={disabled} className="grid gap-5 sm:grid-cols-2">
            {/* Store name */}

            <label className="block space-y-2">
              <span className="block text-sm font-semibold text-ink">نام فروشگاه</span>

              <input
                type="text"
                required
                maxLength={100}
                autoComplete="organization"
                value={storeName}
                onChange={(event) => {
                  setStoreName(event.target.value);

                  setError(null);
                  setNotice(null);
                }}
                placeholder="نام فروشگاه را وارد کنید"
                className={inputClass}
              />

              <span className="block text-xs leading-6 text-muted">
                نامی که برای معرفی فروشگاه استفاده می‌شود. حداکثر ۱۰۰ نویسه.
              </span>
            </label>

            {/* Store phone */}

            <label className="block space-y-2">
              <span className="block text-sm font-semibold text-ink">شماره تماس فروشگاه</span>

              <input
                type="tel"
                required
                minLength={5}
                maxLength={30}
                autoComplete="tel"
                inputMode="tel"
                dir="ltr"
                value={storePhone}
                onChange={(event) => {
                  setStorePhone(event.target.value);

                  setError(null);
                  setNotice(null);
                }}
                placeholder="02112345678"
                className={inputClass}
              />

              <span className="block text-xs leading-6 text-muted">
                شماره تماس عمومی فروشگاه. بین ۵ تا ۳۰ نویسه.
              </span>
            </label>
          </fieldset>

          {/* Explanation */}

          <div className="rounded-xl bg-canvas p-4">
            <p className="text-sm leading-7 text-muted">
              این صفحه فقط نام و شماره تماس فروشگاه را تغییر می‌دهد. تنظیمات هشدار انقضا و مدت رزرو
              موقت کالا در صفحه «تنظیمات انبار» مدیریت می‌شوند و هنگام ذخیره اطلاعات این فرم حفظ
              خواهند شد.
            </p>
          </div>

          {/* Submit */}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={disabled || !changed}
              className="min-h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "در حال ذخیره..." : "ذخیره اطلاعات فروشگاه"}
            </button>

            <span className="text-xs leading-6 text-muted">
              فقط اطلاعات تغییریافته فروشگاه ذخیره می‌شوند.
            </span>
          </div>
        </form>
      )}

      {unsavedDialog}
    </section>
  );
}
