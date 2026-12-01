"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  getInventorySettings,
} from "../api/inventory-settings-api";

import type {
  InventoryLotListItem,
} from "../schemas/inventory-schema";

import {
  InventoryLotDialog,
  type InventoryLotAction,
} from "./inventory-lot-dialog";

import type {
  Props,
  SelectedOperation,
} from "../types/inventory-table-types";

import {
  tehranToday,
  addCalendarDays,
} from "../lib/inventory-table-dates";

import {
  InventoryTableMobile,
} from "./inventory-table-parts/inventory-table-mobile";

import {
  InventoryTableDesktop,
} from "./inventory-table-parts/inventory-table-desktop";

/*
 * ==================================================
 * 10. INVENTORY TABLE
 * ==================================================
 */

export function InventoryTable({
  items,
  disabled,
  onRefresh,
}: Props) {
  /*
   * ================================================
   * 11. SELECTED OPERATION
   * ================================================
   */

  const [
    selectedOperation,
    setSelectedOperation,
  ] = useState<
    SelectedOperation | null
  >(null);

  /*
   * ================================================
   * 12. EXPIRY SETTINGS
   * ================================================
   *
   * The warning period must come from
   * the real backend settings.
   *
   * Do not hardcode 30 days.
   */

  const [
    expiryWarningDays,
    setExpiryWarningDays,
  ] = useState<number | null>(
    null,
  );

  const [
    expirySettingsFailed,
    setExpirySettingsFailed,
  ] = useState(false);

  /*
   * ================================================
   * 13. LOAD EXPIRY SETTINGS
   * ================================================
   *
   * Re-check settings when a fresh list of
   * inventory items is received.
   *
   * This also supports manual inventory
   * refresh without using a hardcoded
   * warning period.
   */

  useEffect(() => {
    const controller =
      new AbortController();

    void getInventorySettings(
      controller.signal,
    ).then(
      (settings) => {
        if (
          controller.signal.aborted
        ) {
          return;
        }

        const warningDays =
          settings.expiry_warning_days;

        if (
          !Number.isSafeInteger(
            warningDays,
          ) ||
          warningDays < 0
        ) {
          setExpiryWarningDays(
            null,
          );

          setExpirySettingsFailed(
            true,
          );

          return;
        }

        setExpiryWarningDays(
          warningDays,
        );

        setExpirySettingsFailed(
          false,
        );
      },

      () => {
        if (
          controller.signal.aborted
        ) {
          return;
        }

        setExpiryWarningDays(
          null,
        );

        setExpirySettingsFailed(
          true,
        );
      },
    );

    return () => {
      controller.abort();
    };
  }, [items]);

  /*
   * ================================================
   * 14. DERIVED EXPIRY DATES
   * ================================================
   */

  const today =
    tehranToday();

  const warningUntil =
    expiryWarningDays === null
      ? null
      : addCalendarDays(
          today,
          expiryWarningDays,
        );

  /*
   * ================================================
   * 15. OPEN LOT OPERATION
   * ================================================
   */

  function openOperation(
    lot: InventoryLotListItem,
    mode: InventoryLotAction,
  ) {
    if (disabled) {
      return;
    }

    setSelectedOperation({
      lot,
      mode,
    });
  }

  /*
   * ================================================
   * 16. RENDER
   * ================================================
   */

  return (
    <>
      {/*
       * ============================================
       * 17. EXPIRY SETTINGS ERROR
       * ============================================
       */}

      {expirySettingsFailed && (
        <div
          role="alert"
          className="mx-4 mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900"
        >
          تنظیمات هشدار تاریخ انقضا
          دریافت نشد. تا زمان دریافت
          تنظیمات، وضعیت سری‌های
          منقضی‌نشده با قطعیت مشخص
          نمی‌شود.
        </div>
      )}

      <InventoryTableMobile
        items={items}
        disabled={disabled}
        today={today}
        warningUntil={warningUntil}
        expirySettingsFailed={expirySettingsFailed}
        openOperation={openOperation}
      />

      <InventoryTableDesktop
        items={items}
        disabled={disabled}
        today={today}
        warningUntil={warningUntil}
        expirySettingsFailed={expirySettingsFailed}
        openOperation={openOperation}
      />

      {/*
       * ============================================
       * 20. EXISTING LOT ACTION DIALOG
       * ============================================
       *
       * Preserve existing edit and adjustment
       * behavior. These actions will be debugged
       * separately using their API dependencies.
       */}

      {selectedOperation && (
        <InventoryLotDialog
          key={`${selectedOperation.lot.id}:${selectedOperation.mode}`}
          lot={
            selectedOperation.lot
          }
          initialMode={
            selectedOperation.mode
          }
          disabled={disabled}
          onRefresh={onRefresh}
          onClose={() => {
            setSelectedOperation(
              null,
            );
          }}
        />
      )}
    </>
  );
}
