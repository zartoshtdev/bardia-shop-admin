"use client";

import type {
  InventoryLotsResponse,
} from "../../schemas/inventory-schema";

import type {
  InventoryLoadState,
} from "../../types/inventory-manager-types";

import {
  refreshTimeFormatter,
} from "../../lib/inventory-manager-formatters";

type Props = {
  currentState: InventoryLoadState | null;

  loadError: string | null;

  data: InventoryLotsResponse | null;

  loading: boolean;

  reloadInventory: () => Promise<void>;
};

export function InventoryManagerStatus({
  currentState,
  loadError,
  data,
  loading,
  reloadInventory,
}: Props) {
  return (
    <>
          {/*
           * ========================================
           * 20.3. LAST SUCCESSFUL REFRESH
           * ========================================
           */}

          <div
            role="status"
            className="text-xs text-muted"
          >

            {currentState?.loadedAt

              ? `آخرین دریافت موفق: ${refreshTimeFormatter.format(
                  new Date(
                    currentState.loadedAt,
                  ),
                )} به وقت تهران`

              : "هنوز اطلاعاتی از سرور دریافت نشده است."}

          </div>

          {/*
           * ========================================
           * 20.4. ERROR MESSAGE
           * ========================================
           */}

          {loadError && (

            <section

              role="alert"

              className="rounded-2xl border border-red-200 bg-red-50 p-5"

            >

              <p className="text-sm leading-7 text-red-800">
                {loadError}
              </p>

              {data && (

                <p className="mt-2 text-xs text-red-700">
                  اطلاعات نمایش‌داده‌شده مربوط
                  به آخرین دریافت موفق هستند
                  و ممکن است تغییر کرده باشند.
                </p>

              )}

              <button

                type="button"

                onClick={() => {
                  void reloadInventory();
                }}

                disabled={loading}

                className="mt-3 min-h-10 rounded-xl border border-red-200 bg-surface px-4 text-sm font-medium text-ink disabled:opacity-50"

              >
                تلاش مجدد
              </button>

            </section>

          )}
    </>
  );
}
