"use client";

import type { EditorialKind, EditorialSort, EditorialStatus } from "../schemas/editorial";

import { ui } from "../shared/ui-copy";

type Props = {
  kind: EditorialKind;
  query: string;
  status: EditorialStatus;
  sort: EditorialSort;
  limit: number;

  onQuery(value: string): void;
  onStatus(value: EditorialStatus): void;
  onSort(value: EditorialSort): void;
  onLimit(value: number): void;
};

const inputStyle =
  "mt-1 block min-h-11 w-full rounded-xl border border-border bg-canvas px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-brand";

export function EditorialControls({
  kind,
  query,
  status,
  sort,
  limit,
  onQuery,
  onStatus,
  onSort,
  onLimit,
}: Props) {
  return (
    <section
      aria-label={ui.filters}
      className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
    >
      <label className="text-sm font-medium text-ink">
        {ui.search}

        <input
          className={inputStyle}
          type="search"
          maxLength={200}
          value={query}
          placeholder={kind === "authors" ? ui.searchAuthor : ui.searchCategory}
          onChange={(event) => onQuery(event.target.value)}
        />
      </label>

      <label className="text-sm font-medium text-ink">
        {ui.status}

        <select
          className={inputStyle}
          value={status}
          onChange={(event) => onStatus(event.target.value as EditorialStatus)}
        >
          <option value="all">{ui.all}</option>
          <option value="true">{ui.active}</option>
          <option value="false">{ui.inactive}</option>
        </select>
      </label>

      <label className="text-sm font-medium text-ink">
        {ui.order}

        <select
          className={inputStyle}
          value={sort}
          onChange={(event) => onSort(event.target.value as EditorialSort)}
        >
          <option value="newest">{ui.newest}</option>
          <option value="oldest">{ui.oldest}</option>
        </select>
      </label>

      <label className="text-sm font-medium text-ink">
        {ui.perPage}

        <select
          className={inputStyle}
          value={limit}
          onChange={(event) => onLimit(Number(event.target.value))}
        >
          {[10, 20, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}
