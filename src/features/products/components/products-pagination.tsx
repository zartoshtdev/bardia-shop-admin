"use client";

import {
  formatCount,
} from "./product-list-primitives";

type Props = {
  page: number;

  pages: number;

  total: number;

  onPageChange: (
    page: number,
  ) => void;
};

const buttonClass =
  "min-h-11 rounded-xl border border-border px-4 text-sm text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40";

export function ProductsPagination({
  page,
  pages,
  total,
  onPageChange,
}: Props) {
  return (
    <div className="flex flex-col gap-4 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="text-xs text-muted">
        صفحه{" "}
        {formatCount(page)}
        {" از "}
        {formatCount(pages)}
        {" — "}
        مجموع{" "}
        {formatCount(total)}
        {" محصول"}
      </p>

      {pages > 1 && (
        <nav
          aria-label="صفحه‌بندی محصولات"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() =>
              onPageChange(
                page - 1,
              )
            }
            className={buttonClass}
          >
            قبلی
          </button>

          <span className="px-2 text-xs text-muted">
            {formatCount(page)}
            {" / "}
            {formatCount(pages)}
          </span>

          <button
            type="button"
            disabled={page >= pages}
            onClick={() =>
              onPageChange(
                page + 1,
              )
            }
            className={buttonClass}
          >
            بعدی
          </button>
        </nav>
      )}
    </div>
  );
}