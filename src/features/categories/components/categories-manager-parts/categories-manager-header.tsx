"use client";

import type {
  Dispatch,
  SetStateAction,
} from "react";

import {
  Plus,
  RefreshCw,
} from "lucide-react";

import type {
  Notice,
} from "../../types/categories-manager-types";

import type {
  CategoryDialogMode,
} from "../category-dialog";

type Props = {
  initialLoading: boolean;
  refreshing: boolean;
  dialogBusy: boolean;
  canMutate: boolean;

  setNotice: Dispatch<
    SetStateAction<Notice | null>
  >;

  reload: (
    preferredId?: string,
  ) => Promise<boolean>;

  openDialog: (
    mode: CategoryDialogMode,
  ) => void;
};

export function CategoriesManagerHeader({
  initialLoading,
  refreshing,
  dialogBusy,
  canMutate,
  setNotice,
  reload,
  openDialog,
}: Props) {
  return (
    <>
      {/* Page title and category creation/refresh actions. */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-ink">
            مدیریت دسته‌بندی‌ها
          </h1>

          <p className="text-sm leading-7 text-muted">
            دسته‌های اصلی، زیرشاخه‌ها و
            ویژگی‌های ارث‌رسیده فروشگاه را
            مدیریت کنید.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              void reload();
            }}
            disabled={
              initialLoading ||
              refreshing ||
              dialogBusy
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              aria-hidden="true"
              className={
                refreshing ? "animate-spin" : ""
              }
            />

            بازخوانی
          </button>

          <button
            type="button"
            disabled={!canMutate || dialogBusy}
            onClick={() =>
              openDialog({
                kind: "create",
                parentId: null,
              })
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:opacity-50"
          >
            <Plus size={18} aria-hidden="true" />

            دسته اصلی جدید
          </button>
        </div>
      </header>
    </>
  );
}
