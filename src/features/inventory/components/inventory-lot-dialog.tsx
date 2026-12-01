"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  adjustInventoryLot,
  updateInventoryLot,
} from "../api/inventory-api";

import {
  adjustInventoryLotInputSchema,
  updateInventoryLotInputSchema,
  type InventoryLotListItem,
} from "../schemas/inventory-schema";

import {
  readPendingAdjustment,
  savePendingAdjustment,
  clearPendingAdjustment,
  getPendingAdjustmentKey,
  type PendingInventoryAdjustment,
} from "../shared/lib/pending-inventory-adjustment";

import type {
  InventoryLotAction,
} from "../types/inventory-lot-dialog-types";

export type {
  InventoryLotAction,
} from "../types/inventory-lot-dialog-types";

import {
  parsePositiveInteger,
} from "../lib/inventory-lot-parsers";

import {
  getErrorMessage,
  isDefinitivelyRejected,
  hasUncertainOutcome,
} from "../lib/inventory-lot-errors";

import {
  InventoryLotHeader,
} from "./inventory-lot-parts/inventory-lot-header";

import {
  InventoryLotSnapshot,
} from "./inventory-lot-parts/inventory-lot-snapshot";

import {
  InventoryLotModeTabs,
} from "./inventory-lot-parts/inventory-lot-mode-tabs";

import {
  InventoryLotFeedback,
} from "./inventory-lot-parts/inventory-lot-feedback";

import {
  InventoryLotPendingOperation,
} from "./inventory-lot-parts/inventory-lot-pending-operation";

import {
  InventoryLotAdjustmentForm,
} from "./inventory-lot-parts/inventory-lot-adjustment-form";

import {
  InventoryLotEditForm,
} from "./inventory-lot-parts/inventory-lot-edit-form";

/*
 * ==================================================
 * 02. TYPES
 * ==================================================
 */

type Props = {
  lot: InventoryLotListItem;

  initialMode: InventoryLotAction;

  disabled: boolean;

  onClose: () => void;

  onRefresh: () => void;
};

export function InventoryLotDialog({
  lot,
  initialMode,
  disabled,
  onClose,
  onRefresh,
}: Props) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const busyRef =
    useRef(false);

  const [mode, setMode] =
    useState<InventoryLotAction>(
      initialMode,
    );

  /*
   * ================================================
   * 09. SHARED STATE
   * ================================================
   */

  const [busy, setBusy] =
    useState(false);

  const [finished, setFinished] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  /*
   * ================================================
   * 10. ADJUSTMENT FORM
   * ================================================
   */

  const [direction, setDirection] =
    useState<"increase" | "decrease">(
      "increase",
    );

  const [amountText, setAmountText] =
    useState("");

  const [adjustReason, setAdjustReason] =
    useState("");

  const [adjustConfirmed, setAdjustConfirmed] =
    useState(false);

  /*
   * ================================================
   * 11. PERSISTED OPERATION STATE
   * ================================================
   */

  const [storageReady, setStorageReady] =
    useState(false);

  const [storageError, setStorageError] =
    useState<string | null>(null);

  const [pending, setPending] =
    useState<
      PendingInventoryAdjustment | null
    >(null);

  /*
   * ================================================
   * 12. EDIT FORM
   * ================================================
   */

  const [batchCode, setBatchCode] =
    useState(lot.batch_code);

  const [expiresOn, setExpiresOn] =
    useState(lot.expires_on);

  const [sellable, setSellable] =
    useState(lot.sellable);

  const [editReason, setEditReason] =
    useState("");

  const [
    allocationConfirmed,
    setAllocationConfirmed,
  ] = useState(false);

  const [
    editOutcomeUncertain,
    setEditOutcomeUncertain,
  ] = useState(false);

  /*
   * ================================================
   * 13. OPEN NATIVE DIALOG
   * ================================================
   */

useEffect(() => {
  const dialog = dialogRef.current;

  if (dialog && !dialog.open) {
    dialog.showModal();
  }
}, []);
  /*
   * ================================================
   * 14. RESTORE PENDING ADJUSTMENT
   * ================================================
   *
   * If the page was refreshed after a timeout,
   * load the original operation instead of
   * generating a new one.
   */

  useEffect(() => {
    try {
      const stored =
        readPendingAdjustment(
          lot.id,
        );

      setPending(stored);

      if (stored) {
        setMode("adjust");
      }
    } catch {
      setStorageError(
        "اطلاعات عملیات قبلی در مرورگر قابل خواندن نیست. برای جلوگیری از اصلاح تکراری، ارسال عملیات جدید مسدود شده است.",
      );
    } finally {
      setStorageReady(true);
    }
  }, [lot.id]);

  /*
   * ================================================
   * 15. DETECT CROSS-TAB STORAGE CHANGES
   * ================================================
   */

  useEffect(() => {
    const key =
      getPendingAdjustmentKey(
        lot.id,
      );

    function handleStorage(
      event: StorageEvent,
    ) {
      if (event.key !== key) {
        return;
      }

      try {
        const latest =
          readPendingAdjustment(
            lot.id,
          );

        setPending(latest);

        if (latest) {
          setMode("adjust");
        }
      } catch {
        setStorageError(
          "وضعیت عملیات ذخیره‌شده تغییر کرده است. تا بررسی آن، عملیات جدید انجام ندهید.",
        );
      }
    }

    window.addEventListener(
      "storage",
      handleStorage,
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage,
      );
    };
  }, [lot.id]);

  /*
   * ================================================
   * 16. DERIVED QUANTITIES
   * ================================================
   */

  const allocated =
    lot.held + lot.committed;

  const enteredAmount =
    parsePositiveInteger(
      amountText,
    );

  const delta =
    enteredAmount === null
      ? null
      : direction === "increase"
        ? enteredAmount
        : -enteredAmount;

  const estimatedPhysical =
    delta === null
      ? null
      : lot.on_hand + delta;

  const estimateAllowed =
    estimatedPhysical === null ||
    (
      estimatedPhysical >= allocated &&
      estimatedPhysical <=
        1_000_000_000
    );

  const metadataChanged =
    batchCode.trim() !==
      lot.batch_code ||
    expiresOn !== lot.expires_on ||
    sellable !== lot.sellable;

  const hasAllocations =
    allocated > 0;

  const formDisabled =
    busy ||
    disabled ||
    finished ||
    !storageReady ||
    storageError !== null;

  /*
   * ================================================
   * 17. CLOSE DIALOG
   * ================================================
   */

  function closeDialog() {
    if (busyRef.current) {
      return;
    }

    dialogRef.current?.close();
  }

  /*
   * ================================================
   * 18. HANDLE MODE CHANGE
   * ================================================
   */

  function changeMode(
    nextMode: InventoryLotAction,
  ) {
    if (
      busyRef.current ||
      finished ||
      pending
    ) {
      return;
    }

    setMode(nextMode);

    setError(null);

    setSuccess(null);
  }

  /*
   * ================================================
   * 19. SEND OR RETRY A PERSISTED ADJUSTMENT
   * ================================================
   *
   * The exact same payload is sent for retry.
   *
   * A new UUID is NEVER generated here.
   */

  async function sendAdjustment(
    operation: PendingInventoryAdjustment,
  ) {
    if (
      busyRef.current ||
      finished ||
      disabled ||
      storageError
    ) {
      return;
    }

    /*
     * ----------------------------------------------
     * 19.1. VERIFY PERSISTED OPERATION
     * ----------------------------------------------
     */

    try {
      const stored =
        readPendingAdjustment(
          lot.id,
        );

      if (
        !stored ||
        JSON.stringify(
          stored.payload,
        ) !==
          JSON.stringify(
            operation.payload,
          )
      ) {
        setStorageError(
          "اطلاعات عملیات ذخیره‌شده با درخواست فعلی یکسان نیست. عملیات مسدود شد.",
        );

        return;
      }
    } catch {
      setStorageError(
        "بررسی شناسه ذخیره‌شده ممکن نیست. عملیات ارسال نشد.",
      );

      return;
    }

    /*
     * ----------------------------------------------
     * 19.2. LOCK MUTATION
     * ----------------------------------------------
     */

    busyRef.current = true;

    setBusy(true);

    setError(null);

    setSuccess(null);

    /*
     * ----------------------------------------------
     * 19.3. EXECUTE REAL BACKEND REQUEST
     * ----------------------------------------------
     */

    try {
      const result =
        await adjustInventoryLot(
          lot.id,
          operation.payload,
        );

      /*
       * --------------------------------------------
       * 19.4. CLEAR RESOLVED OPERATION
       * --------------------------------------------
       */

      try {
        clearPendingAdjustment(
          lot.id,
          operation.payload.operation_id,
        );

        setPending(null);
      } catch {
        /*
         * Backend succeeded, but the local
         * pending record could not be cleared.
         *
         * Do not treat backend success as a
         * failed stock adjustment.
         */

        setError(
          "اصلاح موجودی در سرور موفق بود، اما پاک‌سازی شناسه ذخیره‌شده در مرورگر انجام نشد. پیش از عملیات بعدی این وضعیت باید بررسی شود.",
        );
      }

      /*
       * --------------------------------------------
       * 19.5. SHOW SUCCESS
       * --------------------------------------------
       */

      setFinished(true);

      setSuccess(
        result.replayed
          ? "این اصلاح قبلاً انجام شده بود. سرور نتیجه همان عملیات را برگرداند و موجودی دوباره تغییر نکرد."
          : "اصلاح موجودی با موفقیت ثبت شد.",
      );

      onRefresh();
    } catch (requestError) {
      /*
       * --------------------------------------------
       * 19.6. DEFINITIVE REJECTION
       * --------------------------------------------
       */

      if (
        isDefinitivelyRejected(
          requestError,
        )
      ) {
        try {
          clearPendingAdjustment(
            lot.id,
            operation.payload.operation_id,
          );

          setPending(null);

          setError(
            getErrorMessage(
              requestError,
            ),
          );
        } catch {
          setStorageError(
            "درخواست رد شد، اما وضعیت ذخیره‌شده مرورگر پاک نشد. عملیات جدید مسدود است.",
          );
        }
      } else {
        /*
         * ------------------------------------------
         * 19.7. UNKNOWN OR RETRYABLE OUTCOME
         * ------------------------------------------
         *
         * Keep the original operation.
         *
         * Do not generate a new UUID.
         */

        setPending(operation);

        setError(
          "نتیجه این اصلاح هنوز قطعی نیست. ممکن است موجودی در سرور تغییر کرده باشد. فقط با همان شناسه و همان اطلاعات، عملیات را دوباره بررسی یا ارسال کنید.",
        );

        onRefresh();
      }
    } finally {
      busyRef.current = false;

      setBusy(false);
    }
  }

  /*
   * ================================================
   * 20. CREATE NEW ADJUSTMENT OPERATION
   * ================================================
   */

  async function submitAdjustment(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      busyRef.current ||
      pending ||
      formDisabled
    ) {
      return;
    }

    setError(null);

    /*
     * ----------------------------------------------
     * 20.1. VALIDATE AMOUNT
     * ----------------------------------------------
     */

    if (delta === null) {
      setError(
        "تعداد باید یک عدد صحیح بین ۱ تا ۱٬۰۰۰٬۰۰۰ باشد.",
      );

      return;
    }

    /*
     * ----------------------------------------------
     * 20.2. CHECK CURRENT SNAPSHOT
     * ----------------------------------------------
     *
     * This is a UI precheck only.
     *
     * Backend performs the authoritative
     * concurrency-safe validation.
     */

    if (!estimateAllowed) {
      setError(
        "موجودی تخمینی خارج از محدوده مجاز است. موجودی فیزیکی نباید از رزروها و تعهدهای سفارش کمتر شود یا از سقف انبار عبور کند.",
      );

      return;
    }

    if (!adjustConfirmed) {
      setError(
        "ابتدا تغییر موجودی را تأیید کنید.",
      );

      return;
    }

    /*
     * ----------------------------------------------
     * 20.3. VALIDATE REQUEST
     * ----------------------------------------------
     */

    const parsed =
      adjustInventoryLotInputSchema.safeParse({
        operation_id:
          crypto.randomUUID(),

        delta,

        reason: adjustReason,
      });

    if (!parsed.success) {
      setError(
        "تعداد یا دلیل اصلاح موجودی معتبر نیست.",
      );

      return;
    }

    /*
     * ----------------------------------------------
     * 20.4. PERSIST BEFORE HTTP REQUEST
     * ----------------------------------------------
     */

    let operation:
      PendingInventoryAdjustment;

    try {
      operation =
        savePendingAdjustment(
          lot.id,
          parsed.data,
        );

      setPending(operation);
    } catch {
      /*
       * Important:
       *
       * If localStorage is unavailable or
       * another operation exists, do not
       * submit the HTTP request.
       */

      setStorageError(
        "ذخیره امن شناسه عملیات ممکن نیست یا اصلاح دیگری برای این سری در انتظار نتیجه است. هیچ درخواست اصلاحی ارسال نشد.",
      );

      return;
    }

    /*
     * ----------------------------------------------
     * 20.5. EXECUTE PERSISTED OPERATION
     * ----------------------------------------------
     */

    await sendAdjustment(
      operation,
    );
  }

  /*
   * ================================================
   * 21. UPDATE LOT METADATA
   * ================================================
   */

  async function submitEdit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      busyRef.current ||
      pending ||
      formDisabled ||
      editOutcomeUncertain
    ) {
      return;
    }

    setError(null);

    /*
     * ----------------------------------------------
     * 21.1. REQUIRE ACTUAL CHANGE
     * ----------------------------------------------
     */

    if (!metadataChanged) {
      setError(
        "هیچ تغییری در مشخصات سری ایجاد نشده است.",
      );

      return;
    }

    /*
     * ----------------------------------------------
     * 21.2. ALLOCATION WARNING
     * ----------------------------------------------
     */

    if (
      hasAllocations &&
      !allocationConfirmed
    ) {
      setError(
        "این سری دارای موجودی رزروشده یا متعهد به سفارش است. ابتدا هشدار تأثیر تغییرات را تأیید کنید.",
      );

      return;
    }

    /*
     * ----------------------------------------------
     * 21.3. VALIDATE REQUEST BODY
     * ----------------------------------------------
     */

    const parsed =
      updateInventoryLotInputSchema.safeParse({
        batch_code: batchCode,

        expires_on: expiresOn,

        sellable,

        reason: editReason,
      });

    if (!parsed.success) {
      setError(
        "کد سری، تاریخ انقضا یا دلیل تغییر معتبر نیست.",
      );

      return;
    }

    /*
     * ----------------------------------------------
     * 21.4. LOCK MUTATION
     * ----------------------------------------------
     */

    busyRef.current = true;

    setBusy(true);

    /*
     * ----------------------------------------------
     * 21.5. UPDATE REAL BACKEND
     * ----------------------------------------------
     */

    try {
      await updateInventoryLot(
        lot.id,
        parsed.data,
      );

      setFinished(true);

      setSuccess(
        "مشخصات سری با موفقیت ویرایش شد. فهرست انبار از سرور تازه‌سازی می‌شود.",
      );

      onRefresh();
    } catch (requestError) {
      if (
        hasUncertainOutcome(
          requestError,
        )
      ) {
        /*
         * PUT has no idempotency guarantee.
         *
         * Block repeated submission until
         * the user checks server state.
         */

        setEditOutcomeUncertain(true);

        setError(
          "نتیجه ویرایش مشخص نیست. درخواست را دوباره ارسال نکنید. ابتدا اطلاعات این سری را در فهرست تازه‌سازی‌شده بررسی کنید.",
        );

        onRefresh();
      } else {
        setError(
          getErrorMessage(
            requestError,
          ),
        );
      }
    } finally {
      busyRef.current = false;

      setBusy(false);
    }
  }

  /*
   * ================================================
   * 22. RENDER
   * ================================================
   */

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(event) => {
        if (busyRef.current) {
          event.preventDefault();
        }
      }}
      aria-labelledby="inventory-lot-dialog-title"
className="fixed left-1/2 top-1/2 m-0 max-h-[90vh] w-[94vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <InventoryLotHeader
        lot={lot}
        busy={busy}
        closeDialog={closeDialog}
      />
      <div className="space-y-5 p-5">
        <InventoryLotSnapshot
          lot={lot}
        />

        <InventoryLotModeTabs
          mode={mode}
          changeMode={changeMode}
          busy={busy}
          finished={finished}
          pending={pending}
        />

        <InventoryLotFeedback
          storageError={storageError}
          error={error}
          success={success}
        />

        <InventoryLotPendingOperation
          pending={pending}
          finished={finished}
          busy={busy}
          disabled={disabled}
          storageError={storageError}
          sendAdjustment={sendAdjustment}
        />

        <InventoryLotAdjustmentForm
          mode={mode}
          pending={pending}
          finished={finished}
          direction={direction}
          setDirection={setDirection}
          amountText={amountText}
          setAmountText={setAmountText}
          adjustReason={adjustReason}
          setAdjustReason={setAdjustReason}
          adjustConfirmed={adjustConfirmed}
          setAdjustConfirmed={setAdjustConfirmed}
          estimatedPhysical={estimatedPhysical}
          estimateAllowed={estimateAllowed}
          allocated={allocated}
          formDisabled={formDisabled}
          busy={busy}
          submitAdjustment={submitAdjustment}
        />

        <InventoryLotEditForm
          mode={mode}
          finished={finished}
          formDisabled={formDisabled}
          pending={pending}
          editOutcomeUncertain={editOutcomeUncertain}
          batchCode={batchCode}
          setBatchCode={setBatchCode}
          expiresOn={expiresOn}
          setExpiresOn={setExpiresOn}
          sellable={sellable}
          setSellable={setSellable}
          editReason={editReason}
          setEditReason={setEditReason}
          allocated={allocated}
          hasAllocations={hasAllocations}
          metadataChanged={metadataChanged}
          allocationConfirmed={allocationConfirmed}
          setAllocationConfirmed={setAllocationConfirmed}
          busy={busy}
          submitEdit={submitEdit}
        />
      </div>
    </dialog>
  );
}
