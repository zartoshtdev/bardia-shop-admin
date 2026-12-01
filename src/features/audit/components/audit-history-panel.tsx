"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  usePathname,
  useSearchParams,
} from "next/navigation";

import {
  getAuditOverview,
} from "../api/audit-overview-api";

import {
  auditOverviewFilterSchema,
  type AuditOverviewEvent,
} from "../schemas/audit-overview-schema";

import {
  entityOptions,
} from "./audit-history-parts/audit-labels";

import {
  getErrorMessage,
} from "./audit-history-parts/audit-errors";

import {
  defaultDraft,
  getDraftFromQuery,
  readFilters,
  type FilterDraft,
  type LoadState,
} from "./audit-history-parts/audit-filter-model";

import {
  EventDetailsPanel,
} from "./audit-history-parts/audit-event-details";

import {
  AuditPageHeader,
} from "./audit-history-parts/audit-page-header";

import {
  AuditFiltersSection,
} from "./audit-history-parts/audit-filters-section";

import {
  AuditHistoryList,
} from "./audit-history-parts/audit-history-list";

export function AuditHistoryPanel() {
  const pathname = usePathname();

  const searchParams = useSearchParams();

  const queryString = searchParams.toString();

  /*
   * History list reference.
   */

  const historySectionRef =
    useRef<HTMLElement>(null);

  /*
   * Preserve existing smooth navigation.
   */

  const pendingScrollRef =
    useRef(false);

  const releaseTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  /*
   * Remote state.
   */

  const [state, setState] =
    useState<LoadState | null>(null);

  const [
    refreshVersion,
    setRefreshVersion,
  ] = useState(0);

  /*
   * Filter state.
   */

  const [draft, setDraft] =
    useState<FilterDraft>(
      () => getDraftFromQuery(queryString),
    );

  const [
    filterError,
    setFilterError,
  ] = useState<string | null>(null);

  /*
   * Selected event.
   */

  const [
    selectedEvent,
    setSelectedEvent,
  ] = useState<AuditOverviewEvent | null>(
    null,
  );

  const closeDetails = useCallback(() => {
    setSelectedEvent(null);
  }, []);

  /*
   * Request identity.
   */

  const requestKey =
    `${queryString}|${refreshVersion}`;

  /*
   * ==================================================
   * 20. RESTORE FILTERS
   * ==================================================
   */

  useEffect(() => {
    setDraft(
      getDraftFromQuery(queryString),
    );

    setFilterError(null);

    setSelectedEvent(null);
  }, [queryString]);

  /*
   * ==================================================
   * 21. LOAD HISTORY
   * ==================================================
   */

  useEffect(() => {
    const controller =
      new AbortController();

    const parsed =
      readFilters(queryString);

    if (!parsed.success) {
      setState({
        key: requestKey,
        result: null,
        error:
          "پارامترهای آدرس معتبر نیستند.",
      });

      return () => {
        controller.abort();
      };
    }

    void getAuditOverview(
      parsed.data,
      controller.signal,
    ).then(
      (result) => {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          key: requestKey,
          result,
          error: null,
        });
      },

      (cause: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          key: requestKey,
          result: null,
          error: getErrorMessage(cause),
        });
      },
    );

    return () => {
      controller.abort();
    };
  }, [
    queryString,
    refreshVersion,
    requestKey,
  ]);

  /*
   * ==================================================
   * 22. CURRENT RESPONSE
   * ==================================================
   */

  const current =
    state?.key === requestKey
      ? state
      : null;

  const loading = current === null;

  const history =
    current?.result ?? null;

  const error =
    current?.error ?? null;

  /*
   * ==================================================
   * 23. PRESERVE SCROLL SPACE
   * ==================================================
   *
   * No change to existing pagination logic.
   */

  useEffect(() => {
    if (
      !pendingScrollRef.current ||
      loading
    ) {
      return;
    }

    if (releaseTimerRef.current) {
      clearTimeout(
        releaseTimerRef.current,
      );
    }

    releaseTimerRef.current = setTimeout(
      () => {
        const section =
          historySectionRef.current;

        if (section) {
          section.style.minHeight = "";
        }

        pendingScrollRef.current = false;

        releaseTimerRef.current = null;
      },
      800,
    );

    return () => {
      if (releaseTimerRef.current) {
        clearTimeout(
          releaseTimerRef.current,
        );

        releaseTimerRef.current = null;
      }
    };
  }, [
    loading,
    requestKey,
  ]);

  useEffect(() => {
    return () => {
      if (releaseTimerRef.current) {
        clearTimeout(
          releaseTimerRef.current,
        );
      }
    };
  }, []);

  /*
   * ==================================================
   * 24. SMOOTH NAVIGATION
   * ==================================================
   */

  function navigateWithinAudit(
    destination: string,
  ) {
    const section =
      historySectionRef.current;

    if (releaseTimerRef.current) {
      clearTimeout(
        releaseTimerRef.current,
      );

      releaseTimerRef.current = null;
    }

    if (section) {
      const height = Math.ceil(
        section.getBoundingClientRect().height,
      );

      section.style.minHeight =
        `${height}px`;
    }

    pendingScrollRef.current = true;

    /*
     * Same-page query update.
     */

    window.history.pushState(
      null,
      "",
      destination,
    );

    /*
     * Scroll to the history list.
     */

    requestAnimationFrame(() => {
      const target =
        historySectionRef.current;

      if (!target) {
        return;
      }

      const reduceMotion =
        window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;

      target.scrollIntoView({
        behavior: reduceMotion
          ? "auto"
          : "smooth",

        block: "start",
      });
    });
  }

  /*
   * ==================================================
   * 25. APPLY FILTERS
   * ==================================================
   */

  function applyFilters(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setFilterError(null);

    const parsed =
      auditOverviewFilterSchema.safeParse({
        entity:
          draft.entity.trim() ||
          undefined,

        entity_id:
          draft.entityId.trim() ||
          undefined,

        page: 1,

        limit:
          Number(draft.limit),

        sort:
          draft.sort,
      });

    if (!parsed.success) {
      setFilterError(
        "فیلترهای واردشده معتبر نیستند.",
      );

      return;
    }

    const params = new URLSearchParams();

    if (parsed.data.entity) {
      params.set(
        "entity",
        parsed.data.entity,
      );
    }

    if (parsed.data.entity_id) {
      params.set(
        "entity_id",
        parsed.data.entity_id,
      );
    }

    params.set(
      "sort",
      parsed.data.sort ?? "newest",
    );

    params.set(
      "limit",
      String(parsed.data.limit ?? 20),
    );

    params.set("page", "1");

    navigateWithinAudit(
      `${pathname}?${params.toString()}`,
    );
  }

  /*
   * ==================================================
   * 26. CLEAR FILTERS
   * ==================================================
   */

  function clearFilters() {
    setDraft(defaultDraft);

    setFilterError(null);

    setSelectedEvent(null);

    navigateWithinAudit(pathname);
  }

  /*
   * ==================================================
   * 27. PAGINATION
   * ==================================================
   */

  function changePage(nextPage: number) {
    if (
      !history ||
      nextPage < 1 ||
      nextPage > history.pages
    ) {
      return;
    }

    const params = new URLSearchParams(
      queryString,
    );

    params.set(
      "page",
      String(nextPage),
    );

    navigateWithinAudit(
      `${pathname}?${params.toString()}`,
    );
  }

  /*
   * ==================================================
   * 28. REFRESH
   * ==================================================
   */

  function refreshHistory() {
    setSelectedEvent(null);

    setRefreshVersion(
      (value) => value + 1,
    );
  }

  /*
   * ==================================================
   * 29. FILTER OPTIONS
   * ==================================================
   */

  const knownEntity =
    entityOptions.some(
      ([value]) =>
        value === draft.entity,
    );

  const unknownEntity =
    draft.entity.length > 0 &&
    !knownEntity;

  /*
   * ==================================================
   * 30. RENDER
   * ==================================================
   */

  return (
    <div
      dir="rtl"
      className="space-y-6"
    >
      <AuditPageHeader
        loading={loading}
        refreshHistory={refreshHistory}
      />

      <AuditFiltersSection
        draft={draft}
        setDraft={setDraft}
        unknownEntity={unknownEntity}
        filterError={filterError}
        applyFilters={applyFilters}
        clearFilters={clearFilters}
      />

      <AuditHistoryList
        historySectionRef={historySectionRef}
        history={history}
        error={error}
        loading={loading}
        refreshHistory={refreshHistory}
        changePage={changePage}
        setSelectedEvent={setSelectedEvent}
      />
      {/* ===========================================
          EVENT DETAILS PANEL
      =========================================== */}

      {selectedEvent && (
        <EventDetailsPanel
          event={selectedEvent}
          onClose={closeDetails}
        />
      )}
    </div>
  );
}
