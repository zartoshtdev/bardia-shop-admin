"use client";

import type {
  ParsedQuery,
} from "../../types/inventory-history-types";

type Props = {
  parsedQuery: ParsedQuery;

  updateQuery: (
    changes: Record<string, string | null>,
  ) => void;
};

export function InventoryHistoryTabs({
  parsedQuery,
  updateQuery,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 22. TABS
       * ============================================
       */}

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-card">
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={
              parsedQuery.tab ===
              "movements"
            }
            onClick={() =>
              updateQuery({
                tab: "movements",
              })
            }
            className={`min-h-12 rounded-xl px-4 text-sm font-semibold ${
              parsedQuery.tab ===
              "movements"
                ? "bg-brand text-white"
                : "bg-canvas text-ink"
            }`}
          >
            گردش فیزیکی موجودی
          </button>

          <button
            type="button"
            aria-pressed={
              parsedQuery.tab ===
              "audit"
            }
            onClick={() =>
              updateQuery({
                tab: "audit",
              })
            }
            className={`min-h-12 rounded-xl px-4 text-sm font-semibold ${
              parsedQuery.tab ===
              "audit"
                ? "bg-brand text-white"
                : "bg-canvas text-ink"
            }`}
          >
            تاریخچه مدیریتی Audit
          </button>
        </div>
      </section>
    </>
  );
}
