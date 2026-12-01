"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

import Link from "next/link";

import { useRouter, useSearchParams } from "next/navigation";

import { z } from "zod";

import { getInventoryAudit, getInventoryMovements } from "../api/inventory-history-api";

import type { HistoryData, LoadState } from "../types/inventory-history-types";

import { parseHistoryQuery } from "../lib/inventory-history-query";

import { getErrorMessage } from "../lib/inventory-history-errors";

import { InventoryHistoryHeader } from "./inventory-history-parts/inventory-history-header";

import { InventoryHistoryTabs } from "./inventory-history-parts/inventory-history-tabs";

import { InventoryHistoryFilters } from "./inventory-history-parts/inventory-history-filters";

import { InventoryHistoryBanner } from "./inventory-history-parts/inventory-history-banner";

import { InventoryHistoryResults } from "./inventory-history-parts/inventory-history-results";

/*
 * ==================================================
 * 10. HISTORY MANAGER
 * ==================================================
 */

export function InventoryHistoryManager() {
  const router = useRouter();

  const searchParams = useSearchParams();

  /*
   * ================================================
   * 11. URL STATE
   * ================================================
   */

  const queryString = searchParams.toString();

  const parsedQuery = useMemo(() => parseHistoryQuery(queryString), [queryString]);

  /*
   * ================================================
   * 12. INPUT STATE
   * ================================================
   */

  const [lotDraft, setLotDraft] = useState(parsedQuery.filters?.lot_id ?? "");

  const [filterError, setFilterError] = useState<string | null>(null);

  /*
   * ================================================
   * 13. REMOTE DATA STATE
   * ================================================
   */

  const [loadState, setLoadState] = useState<LoadState | null>(null);

  const [reloadVersion, setReloadVersion] = useState(0);

  const requestKey = `${queryString}|${reloadVersion}`;

  /*
   * ================================================
   * 14. SYNC LOT INPUT WITH URL
   * ================================================
   */

  useEffect(() => {
    setLotDraft(parsedQuery.filters?.lot_id ?? "");

    setFilterError(null);
  }, [parsedQuery.filters?.lot_id]);

  /*
   * ================================================
   * 15. LOAD HISTORY
   * ================================================
   *
   * Every request uses no-store through
   * browserApi.
   *
   * Aborting and checking active prevents
   * old responses from replacing new results.
   */

  useEffect(() => {
    if (!parsedQuery.filters) {
      return;
    }

    const filters = parsedQuery.filters;

    const controller = new AbortController();

    let active = true;

    setLoadState({
      key: requestKey,

      loading: true,

      data: null,

      error: null,

      loadedAt: null,
    });

    async function load() {
      try {
        let data: HistoryData;

        if (parsedQuery.tab === "movements") {
          const response = await getInventoryMovements(filters, controller.signal);

          data = {
            tab: "movements",
            response,
          };
        } else {
          const response = await getInventoryAudit(filters, controller.signal);

          data = {
            tab: "audit",
            response,
          };
        }

        if (!active || controller.signal.aborted) {
          return;
        }

        setLoadState({
          key: requestKey,

          loading: false,

          data,

          error: null,

          loadedAt: Date.now(),
        });
      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setLoadState({
          key: requestKey,

          loading: false,

          data: null,

          error: getErrorMessage(error),

          loadedAt: null,
        });
      }
    }

    void load();

    return () => {
      active = false;

      controller.abort();
    };
  }, [parsedQuery, requestKey]);

  /*
   * ================================================
   * 16. UPDATE HISTORY URL
   * ================================================
   *
   * Filters remain shareable.
   *
   * Changing a filter resets pagination.
   */

  function updateQuery(changes: Record<string, string | null>) {
    const params = new URLSearchParams(queryString);

    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }

    if (!("page" in changes)) {
      params.delete("page");
    }

    const query = params.toString();

    router.push(query ? `/inventory/history?${query}` : "/inventory/history", {
      scroll: false,
    });
  }

  /*
   * ================================================
   * 17. APPLY LOT FILTER
   * ================================================
   */

  function applyLotFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const value = lotDraft.trim();

    if (value && !z.uuid().safeParse(value).success) {
      setFilterError("شناسه سری باید UUID معتبر باشد.");

      return;
    }

    setFilterError(null);

    updateQuery({
      lot_id: value || null,
    });
  }

  /*
   * ================================================
   * 18. CURRENT REQUEST STATE
   * ================================================
   */

  const currentState = loadState?.key === requestKey ? loadState : null;

  const loading = currentState?.loading ?? Boolean(parsedQuery.filters);

  const data = currentState?.data ?? null;

  const error = currentState?.error ?? null;

  /*
   * ================================================
   * 19. INVALID URL
   * ================================================
   */

  if (!parsedQuery.filters) {
    return (
      <div className="space-y-4 rounded-2xl border border-red-200 bg-red-50 p-6">
        <p role="alert" className="text-sm text-red-800">
          {parsedQuery.error}
        </p>

        <Link
          href="/inventory/history"
          className="inline-flex min-h-11 items-center rounded-xl bg-surface px-4 text-sm font-medium text-ink"
        >
          بازگشت به تاریخچه بدون فیلتر
        </Link>
      </div>
    );
  }

  const filters = parsedQuery.filters;

  const pageResult = data?.response ?? null;

  /*
   * ================================================
   * 20. RENDER
   * ================================================
   */

  return (
    <div className="space-y-6">
      <InventoryHistoryHeader loading={loading} setReloadVersion={setReloadVersion} />

      <InventoryHistoryTabs parsedQuery={parsedQuery} updateQuery={updateQuery} />

      <InventoryHistoryFilters
        lotDraft={lotDraft}
        setLotDraft={setLotDraft}
        filterError={filterError}
        setFilterError={setFilterError}
        filters={filters}
        applyLotFilter={applyLotFilter}
        updateQuery={updateQuery}
      />

      <InventoryHistoryBanner parsedQuery={parsedQuery} />

      <InventoryHistoryResults
        loading={loading}
        pageResult={pageResult}
        currentState={currentState}
        parsedQuery={parsedQuery}
        data={data}
        error={error}
        setReloadVersion={setReloadVersion}
        updateQuery={updateQuery}
      />
    </div>
  );
}
