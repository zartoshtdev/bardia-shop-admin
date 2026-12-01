"use client";

import Link from "next/link";

import type {
  InventoryLotsFilters,
} from "../../schemas/inventory-schema";

import type {
  ParsedInventoryQuery,
} from "../../types/inventory-manager-types";

type Props = {
  filters: InventoryLotsFilters | null;

  parsedQuery: ParsedInventoryQuery;
};

export function InventoryManagerInvalidQuery({
  filters,
  parsedQuery,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 19. INVALID URL
       * ============================================
       */}

      {!filters && (

        <section
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        >

          <p>
            {parsedQuery.error}
          </p>

          <Link
            href="/inventory"
            className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-surface px-4 font-medium text-ink"
          >
            حذف فیلترهای نامعتبر
          </Link>

        </section>

      )}
    </>
  );
}
