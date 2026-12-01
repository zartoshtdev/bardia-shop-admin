"use client";

import type { Dispatch, RefObject, SetStateAction } from "react";

import { ChevronDown, PackagePlus } from "lucide-react";

type Props = {
  open: boolean;
  locked: boolean;
  mutationLock: RefObject<boolean>;
  setOpen: Dispatch<SetStateAction<boolean>>;
};

export function InventoryCreateToggle({ open, locked, mutationLock, setOpen }: Props) {
  return (
    <>
      {/*
       * ============================================
       * 16. EXPAND / COLLAPSE BUTTON
       * ============================================
       */}

      <button
        type="button"

        disabled={locked}

        onClick={() => {
          if (!mutationLock.current && !locked) {
            // Once started, the workflow stays open
            // until explicit cancellation or success.
            setOpen(true);
          }
        }}

        aria-expanded={open}

        aria-controls="inventory-create-content"

        className="flex min-h-11 w-full items-center justify-between gap-3 text-right focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
      >
        <span className="flex items-center gap-2 text-base font-bold text-ink">
          <PackagePlus size={21} aria-hidden="true" />
          ثبت سری موجودی جدید
        </span>

        <ChevronDown
          size={20}

          aria-hidden="true"

          className={`shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
    </>
  );
}
