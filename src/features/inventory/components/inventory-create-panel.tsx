"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import type { ProductDetail } from "@/features/products/schemas/product-schema";

import { getProduct } from "@/features/products/api/products-api";

import {
  clearInventoryLotMemory,
  emptyInventoryPicker,
  markInventoryLotPending,
  readInventoryLotMemory,
  writeInventoryLotMemory,
  type InventoryLotMemory,
  type InventoryPickerMemory,
} from "../lib/inventory-create-memory";

import { createInventoryLot } from "../api/inventory-api";

import { createInventoryLotInputSchema } from "../schemas/inventory-schema";

import { InventoryProductPicker } from "./inventory-product-picker";

import { parseQuantity, todayInTehran } from "../lib/inventory-create-parsers";

import { isUncertain, getErrorMessage } from "../lib/inventory-create-errors";

import { InventoryCreateToggle } from "./inventory-create-parts/inventory-create-toggle";

import { InventoryVariantSelection } from "./inventory-create-parts/inventory-variant-selection";

import { InventoryLotForm } from "./inventory-create-parts/inventory-lot-form";

/*
 * ==================================================
 * 01. PROPS
 * ==================================================
 */

type Props = {
  onRefresh: () => void;
};

export function InventoryCreatePanel({ onRefresh }: Props) {
  /*
   * ================================================
   * 09. COMPONENT STATE
   * ================================================
   */

  const [open, setOpen] = useState(false);

  const [product, setProduct] = useState<ProductDetail | null>(null);

  const [variantId, setVariantId] = useState("");

  const [batchCode, setBatchCode] = useState("");

  const [expiresOn, setExpiresOn] = useState("");

  const [quantityText, setQuantityText] = useState("");

  const [sellable, setSellable] = useState(true);

  const [reason, setReason] = useState("");

  const [expiredAccepted, setExpiredAccepted] = useState(false);

  /*
   * ================================================
   * 10. MUTATION STATE
   * ================================================
   */

  const [submitting, setSubmitting] = useState(false);

  const [uncertain, setUncertain] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [success, setSuccess] = useState<string | null>(null);

  const mutationLock = useRef(false);

  const [ready, setReady] = useState(false);

  const [productId, setProductId] = useState<string | null>(null);

  const [pickerMemory, setPickerMemory] = useState<InventoryPickerMemory>(emptyInventoryPicker);

  const [restoreError, setRestoreError] = useState<string | null>(null);

  /**
   * Restore the entire creation process.
   *
   * Never restore product details from storage.
   * Always request real details and variants
   * from the server.
   */
  useEffect(() => {
    let active = true;

    const saved = readInventoryLotMemory();

    if (!saved) {
      setReady(true);

      return () => {
        active = false;
      };
    }

    setOpen(true);

    setProductId(saved.productId);

    setVariantId(saved.variantId);
    setBatchCode(saved.batchCode);
    setExpiresOn(saved.expiresOn);
    setQuantityText(saved.quantityText);

    setSellable(saved.sellable);
    setReason(saved.reason);

    setExpiredAccepted(saved.expiredAccepted);

    setPickerMemory(saved.picker);

    setUncertain(saved.status === "pending");

    if (saved.status === "pending") {
      setError(
        "نتیجه درخواست قبلی مشخص نیست. " +
          "پیش از هر اقدام، سری‌های ثبت‌شده را " +
          "در سرور بررسی کنید؛ ارسال دوباره قفل است.",
      );
    }

    if (!saved.productId) {
      setReady(true);

      return () => {
        active = false;
      };
    }

    void getProduct(saved.productId)
      .then(
        (fresh) => {
          if (active) {
            setProduct(fresh);
          }
        },
        () => {
          if (active) {
            setRestoreError(
              "بازیابی محصول از سرور انجام نشد. " +
                "فرم حفظ شده است؛ اتصال را بررسی " +
                "و صفحه را تازه‌سازی کنید.",
            );
          }
        },
      )
      .finally(() => {
        if (active) {
          setReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  /**
   * Autosave only after hydration.
   *
   * Closed forms must never rewrite
   * an intentionally cleared draft.
   *
   * Do not overwrite a pending POST marker
   * while a request is being submitted.
   */
  useEffect(() => {
    if (!ready || !open || submitting) {
      return;
    }

    const data: InventoryLotMemory = {
      productId,
      variantId,
      batchCode,
      expiresOn,
      quantityText,
      sellable,
      reason,
      expiredAccepted,
      picker: pickerMemory,
      status: uncertain ? "pending" : "editing",
    };

    if (!writeInventoryLotMemory(data)) {
      setRestoreError(
        "ذخیره پیش‌نویس در این مرورگر ممکن نیست؛ " + "فضای ذخیره‌سازی را بررسی کنید.",
      );
    }
  }, [
    ready,
    open,
    submitting,
    productId,
    variantId,
    batchCode,
    expiresOn,
    quantityText,
    sellable,
    reason,
    expiredAccepted,
    pickerMemory,
    uncertain,
  ]);

  /*
   * ================================================
   * 11. DERIVED STATE
   * ================================================
   */

  const selectedVariant = product?.variants.find(
    (variant) => variant.id === variantId && variant.active,
  );

  const expired = Boolean(expiresOn && expiresOn < todayInTehran());

  const locked = submitting || uncertain;

  /*
   * ================================================
   * 12. PRODUCT SELECTION
   * ================================================
   */

  function clearSelectedProduct() {
    setProduct(null);

    setProductId(null);

    setVariantId("");

    setError(null);

    setSuccess(null);
  }

  function chooseProduct(next: ProductDetail) {
    setProduct(next);

    setProductId(next.id);

    setRestoreError(null);

    setVariantId("");

    setBatchCode("");

    setExpiresOn("");

    setQuantityText("");

    setSellable(true);

    setReason("");

    setExpiredAccepted(false);

    setError(null);

    setSuccess(null);
  }

  /*
   * ================================================
   * 13. CANCEL CREATE FORM
   * ================================================
   *
   * I-07 FIX:
   *
   * Close the form and reset all inputs.
   *
   * Never send POST when cancelling.
   *
   * Cancellation is disabled while a request
   * is running or its result is uncertain.
   */

  function cancelCreate() {
    if (mutationLock.current || locked) {
      return;
    }

    clearInventoryLotMemory();

    setOpen(false);

    setProduct(null);

    setProductId(null);

    setPickerMemory(emptyInventoryPicker());

    setRestoreError(null);

    setVariantId("");

    setBatchCode("");

    setExpiresOn("");

    setQuantityText("");

    setSellable(true);

    setReason("");

    setExpiredAccepted(false);

    setError(null);

    setSuccess(null);
  }

  /*
   * ================================================
   * 14. CREATE INVENTORY LOT
   * ================================================
   */

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (mutationLock.current || uncertain) {
      return;
    }

    setError(null);

    setSuccess(null);

    if (!selectedVariant) {
      setError("ابتدا تنوع محصول را انتخاب کنید.");

      return;
    }

    /*
     * ==============================================
     * 14.1. PARSE QUANTITY
     * ==============================================
     */

    const quantity = parseQuantity(quantityText);

    if (quantity === null) {
      setError("تعداد باید یک عدد صحیح باشد؛ ارقام فارسی هم مجازند.");

      return;
    }

    /*
     * ==============================================
     * 14.2. EXPIRED LOT WARNING
     * ==============================================
     */

    if (expired && !expiredAccepted) {
      setError("هشدار ثبت سری منقضی‌شده را تأیید کنید.");

      return;
    }

    /*
     * ==============================================
     * 14.3. VALIDATE INPUT
     * ==============================================
     */

    const parsed = createInventoryLotInputSchema.safeParse({
      variant_id: selectedVariant.id,

      batch_code: batchCode,

      expires_on: expiresOn,

      quantity,

      sellable,

      reason,
    });

    if (!parsed.success) {
      const field = String(parsed.error.issues[0]?.path[0] ?? "");

      const errors: Record<string, string> = {
        batch_code: "کد سری باید بین ۱ تا ۱۰۰ کاراکتر باشد.",

        expires_on: "تاریخ میلادی معتبر وارد کنید.",

        quantity: "تعداد باید صحیح و بین ۱ تا ۱٬۰۰۰٬۰۰۰ باشد.",

        reason: "دلیل عملیات باید بین ۱ تا ۱۰۰۰ کاراکتر باشد.",
      };

      setError(errors[field] ?? "اطلاعات فرم معتبر نیست.");

      return;
    }

    /*
     * ==============================================
     * 14.4. LOCK SUBMISSION
     * ==============================================
     */

    /**
     * Persist the complete in-flight operation
     * BEFORE sending any POST request.
     *
     * If storage fails, do not submit blindly:
     * refreshing could otherwise duplicate stock.
     */
    const pendingSnapshot: InventoryLotMemory = {
      productId,
      variantId,
      batchCode,
      expiresOn,
      quantityText,
      sellable,
      reason,
      expiredAccepted,
      picker: pickerMemory,
      status: "pending",
    };

    if (!writeInventoryLotMemory(pendingSnapshot)) {
      setError(
        "پیش‌نویس در مرورگر ذخیره نشد؛ " + "برای جلوگیری از ثبت تکراری، " + "درخواست ارسال نشد.",
      );

      return;
    }

    mutationLock.current = true;

    setSubmitting(true);

    /*
     * ==============================================
     * 14.5. SEND REQUEST
     * ==============================================
     */

    try {
      await createInventoryLot(parsed.data);

      clearInventoryLotMemory();

      setOpen(false);

      setSuccess("سری جدید ثبت شد و فهرست انبار بازخوانی می‌شود.");

      setProduct(null);

      setProductId(null);

      setPickerMemory(emptyInventoryPicker());

      setVariantId("");

      setBatchCode("");

      setExpiresOn("");

      setQuantityText("");

      setSellable(true);

      setReason("");

      setExpiredAccepted(false);

      onRefresh();
    } catch (requestError) {
      if (isUncertain(requestError)) {
        setUncertain(true);

        setError(
          "نتیجه ثبت مشخص نیست؛ احتمال دارد سری ساخته شده باشد. " +
            "درخواست را دوباره نفرستید. " +
            "تمام صفحات سری‌های این تنوع را بررسی کنید.",
        );

        onRefresh();
      } else {
        // A definitive failed POST can be retried.
        // An uncertain POST remains blocked.
        markInventoryLotPending(false);

        setError(getErrorMessage(requestError));
      }
    } finally {
      mutationLock.current = false;

      setSubmitting(false);
    }
  }

  /*
   * ================================================
   * 15. RENDER
   * ================================================
   */

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      <InventoryCreateToggle
        open={open}
        locked={locked || !ready}
        mutationLock={mutationLock}
        setOpen={setOpen}
      />
      {/*
       * ============================================
       * 17. EXPANDED CONTENT
       * ============================================
       */}

      {open && ready && (
        <div
          id="inventory-create-content"

          className="mt-5 space-y-5 border-t border-border pt-5"
        >
          <p className="text-sm leading-7 text-muted">
            برای محموله تازه سری جدید ثبت کنید. برای افزایش تعداد سری موجود، از عملیات اصلاح تعداد
            استفاده می‌کنیم.
          </p>

          {/*
           * ========================================
           * 18. PRODUCT PICKER
           * ========================================
           */}

          {restoreError && (
            <p role="alert" className="text-sm text-amber-800">
              {restoreError}
            </p>
          )}

          <InventoryProductPicker
            initialSearch={pickerMemory}
            onSearchChange={setPickerMemory}

            disabled={locked}

            onSelectionStart={clearSelectedProduct}

            onSelect={chooseProduct}
          />

          <InventoryVariantSelection
            product={product}
            variantId={variantId}
            locked={locked}
            setVariantId={setVariantId}
          />
          <InventoryLotForm
            selectedVariant={selectedVariant}
            batchCode={batchCode}
            setBatchCode={setBatchCode}
            expiresOn={expiresOn}
            setExpiresOn={setExpiresOn}
            quantityText={quantityText}
            setQuantityText={setQuantityText}
            sellable={sellable}
            setSellable={setSellable}
            reason={reason}
            setReason={setReason}
            expired={expired}
            expiredAccepted={expiredAccepted}
            setExpiredAccepted={setExpiredAccepted}
            locked={locked}
            submitting={submitting}
            uncertain={uncertain}
            error={error}
            submit={submit}
            cancelCreate={cancelCreate}
          />
          {/*
           * ========================================
           * 22. SUCCESS MESSAGE
           * ========================================
           */}

          {success && (
            <p
              role="status"

              className="rounded-xl bg-green-50 p-3 text-sm text-green-800"
            >
              {success}
            </p>
          )}

          {/*
           * ========================================
           * 23. CANCEL BEFORE VARIANT SELECTION
           * ========================================
           */}

          {!selectedVariant && (
            <button
              type="button"

              onClick={cancelCreate}

              disabled={locked}

              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
            >
              انصراف
            </button>
          )}
        </div>
      )}
    </section>
  );
}
