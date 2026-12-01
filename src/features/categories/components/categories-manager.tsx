"use client";

import { useWorkspaceListState } from "@/features/admin-shell/shared/lib/workspace-list-state";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "../api/categories-api";

import type { Category } from "../schemas/category-schema";

import {
  buildCategoryTree,
  flattenCategoryTree,
  searchCategoryTree,
} from "../shared/lib/category-tree";

import {
  CategoryDialog,
  type CategoryDialogMode,
  type CategoryDialogSubmission,
} from "./category-dialog";

import type { Notice } from "../types/categories-manager-types";

import { getErrorMessage, needsReconciliation } from "../lib/categories-manager-errors";

import { CategoriesManagerHeader } from "./categories-manager-parts/categories-manager-header";

import { CategoriesManagerFeedback } from "./categories-manager-parts/categories-manager-feedback";

import { CategoryTreePanel } from "./categories-manager-parts/category-tree-panel";

import { SelectedCategoryPanel } from "./categories-manager-parts/selected-category-panel";

export function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);

  const [initialLoading, setInitialLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);

  const [notice, setNotice] = useState<Notice | null>(null);

  const [query, setQuery] = useWorkspaceListState("categories:query", "");

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const [dialog, setDialog] = useState<CategoryDialogMode | null>(null);

  const [dialogBusy, setDialogBusy] = useState(false);

  const [dialogBlocked, setDialogBlocked] = useState(false);

  const [dialogError, setDialogError] = useState<string | null>(null);

  const [attributesRevision, setAttributesRevision] = useState(0);

  const mutationInProgress = useRef(false);

  /* ==================== 05. APPLY AND VALIDATE CATEGORY TREE ==================== */

  /**
   * Validates and applies the latest category list.
   *
   * The category tree is validated before replacing
   * the current UI state.
   */
  const applyCategories = useCallback((items: Category[], preferredId?: string) => {
    buildCategoryTree(items);

    const byId = new Map(items.map((item) => [item.id, item]));

    setCategories(items);

    setSelectedId((previous) => {
      if (preferredId && byId.has(preferredId)) {
        return preferredId;
      }

      if (previous && byId.has(previous)) {
        return previous;
      }

      return items.find((item) => item.parent_id === null)?.id ?? null;
    });

    setExpandedIds((previous) => {
      const next = new Set([...previous].filter((id) => byId.has(id)));

      /*
       * Expand root categories by default.
       */
      if (next.size === 0) {
        for (const item of items) {
          if (item.parent_id === null) {
            next.add(item.id);
          }
        }
      }

      /*
       * Reveal the path to the category affected
       * by a successful create or update.
       */
      if (preferredId && byId.has(preferredId)) {
        const visited = new Set<string>();

        let currentId = preferredId;

        while (!visited.has(currentId)) {
          visited.add(currentId);

          const parentId = byId.get(currentId)?.parent_id;

          if (!parentId) {
            break;
          }

          next.add(parentId);

          currentId = parentId;
        }
      }

      return next;
    });
  }, []);

  /* ==================== 06. INITIAL LOADING ==================== */

  /**
   * Initial category fetch.
   *
   * The active flag prevents stale responses from
   * updating state after unmounting or effect replay.
   */
  useEffect(() => {
    let active = true;

    void getCategories()
      .then((items) => {
        if (!active) {
          return;
        }

        applyCategories(items);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) {
          setInitialLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [applyCategories]);

  /* ==================== 07. AUTHORITATIVE RELOAD ==================== */

  /**
   * Fetches authoritative category data.
   *
   * Successful reads also invalidate the effective
   * attributes panel.
   */
  const reload = useCallback(
    async (preferredId?: string): Promise<boolean> => {
      setRefreshing(true);

      try {
        const items = await getCategories();

        applyCategories(items, preferredId);

        setLoadError(null);

        setAttributesRevision((current) => current + 1);

        return true;
      } catch (error) {
        setLoadError(getErrorMessage(error));

        return false;
      } finally {
        setRefreshing(false);
      }
    },
    [applyCategories],
  );

  /* ==================== 08. LOCAL SEARCH AND TREE ROWS ==================== */

  /**
   * Search is entirely local.
   * Parent categories remain visible for search matches.
   */
  const searchResult = useMemo(() => searchCategoryTree(categories, query), [categories, query]);

  const effectiveExpandedIds = useMemo(() => {
    if (!query.trim()) {
      return expandedIds;
    }

    return new Set([...expandedIds, ...searchResult.expandedIds]);
  }, [expandedIds, query, searchResult.expandedIds]);

  const rows = useMemo(() => {
    const tree = buildCategoryTree(categories);

    return flattenCategoryTree(tree, effectiveExpandedIds, searchResult.visibleIds);
  }, [categories, effectiveExpandedIds, searchResult.visibleIds]);

  /* ==================== 09. SELECTED CATEGORY DERIVED DATA ==================== */

  const selectedCategory = categories.find((category) => category.id === selectedId) ?? null;

  const directChildrenCount = selectedCategory
    ? categories.filter((category) => category.parent_id === selectedCategory.id).length
    : 0;

  const parentName = selectedCategory?.parent_id
    ? (categories.find((category) => category.id === selectedCategory.parent_id)?.name ?? "نامشخص")
    : "دسته اصلی";

  const canMutate = !initialLoading && !refreshing && loadError === null;

  /* ==================== 10. TREE EXPANSION ACTIONS ==================== */

  function toggleExpanded(id: string) {
    setExpandedIds((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  /* ==================== 11. CATEGORY DIALOG ACTIONS ==================== */

  function openDialog(mode: CategoryDialogMode) {
    if (!canMutate || mutationInProgress.current) {
      return;
    }

    setDialog(mode);
    setDialogBusy(false);
    setDialogBlocked(false);
    setDialogError(null);
    setNotice(null);
  }

  function closeDialog() {
    if (mutationInProgress.current) {
      return;
    }

    const mustReload = dialogBlocked;

    setDialog(null);
    setDialogError(null);
    setDialogBlocked(false);

    /*
     * After an uncertain mutation outcome, obtain
     * fresh data before allowing further changes.
     */
    if (mustReload) {
      void reload();
    }
  }

  /* ==================== 12. CATEGORY MUTATIONS ==================== */

  /**
   * Handles category create, update/move and delete.
   *
   * No optimistic tree updates are performed.
   * The backend remains authoritative.
   */
  async function submitDialog(submission: CategoryDialogSubmission): Promise<void> {
    if (!dialog || mutationInProgress.current || dialogBlocked) {
      return;
    }

    const currentDialog = dialog;

    /*
     * Reject inconsistent operation pairs.
     */
    if ((currentDialog.kind === "delete") !== (submission.kind === "delete")) {
      return;
    }

    mutationInProgress.current = true;

    setDialogBusy(true);
    setDialogError(null);

    let preferredId: string | undefined;

    let successMessage = "";

    try {
      if (submission.kind === "save") {
        if (currentDialog.kind === "create") {
          const created = await createCategory(submission.input);

          preferredId = created.id;

          successMessage = "دسته‌بندی جدید با موفقیت ایجاد شد.";
        } else if (currentDialog.kind === "edit") {
          const updated = await updateCategory(currentDialog.category.id, submission.input);

          preferredId = updated.id;

          successMessage = "تغییرات دسته‌بندی با موفقیت ذخیره شد.";
        }
      } else if (currentDialog.kind === "delete") {
        await deleteCategory(currentDialog.category.id, submission.reason);

        successMessage = "دسته‌بندی با موفقیت حذف شد.";
      }
    } catch (error) {
      setDialogError(getErrorMessage(error));

      setDialogBlocked(needsReconciliation(error));

      return;
    } finally {
      mutationInProgress.current = false;
      setDialogBusy(false);
    }

    /*
     * Only confirmed backend success reaches here.
     *
     * The UI does not change the local category tree
     * until a new authoritative list is received.
     */
    setDialog(null);

    setNotice({
      kind: "success",
      text: successMessage,
    });

    const refreshed = await reload(preferredId);

    if (!refreshed) {
      setNotice({
        kind: "warning",
        text: "عملیات توسط سرور تأیید شد، اما دریافت فهرست تازه موفق نبود. تا بازخوانی موفق، عملیات تغییردهنده غیرفعال است.",
      });
    }
  }

  /* ==================== 13. PAGE LAYOUT AND FEEDBACK ==================== */

  return (
    <div className="space-y-6">
      <CategoriesManagerHeader
        initialLoading={initialLoading}
        refreshing={refreshing}
        dialogBusy={dialogBusy}
        canMutate={canMutate}
        setNotice={setNotice}
        reload={reload}
        openDialog={openDialog}
      />

      <CategoriesManagerFeedback notice={notice} loadError={loadError} categories={categories} />
      {/* ==================== 14. SEARCHABLE CATEGORY TREE ==================== */}
      {initialLoading ? (
        <div
          role="status"
          className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-muted"
        >
          در حال دریافت دسته‌بندی‌ها از سرور...
        </div>
      ) : loadError && categories.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center">
          <p className="text-sm text-muted">
            فهرست دسته‌بندی‌ها در دسترس نیست. برای تلاش مجدد از دکمه بازخوانی استفاده کنید.
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <CategoryTreePanel
            categories={categories}
            query={query}
            setQuery={setQuery}
            rows={rows}
            selectedId={selectedId}
            effectiveExpandedIds={effectiveExpandedIds}
            canMutate={canMutate}
            toggleExpanded={toggleExpanded}
            setSelectedId={setSelectedId}
            openDialog={openDialog}
          />

          <SelectedCategoryPanel
            selectedCategory={selectedCategory}
            parentName={parentName}
            directChildrenCount={directChildrenCount}
            canMutate={canMutate}
            categories={categories}
            attributesRevision={attributesRevision}
            openDialog={openDialog}
          />
        </div>
      )}

      {/* ==================== 17. CATEGORY MUTATION DIALOG ==================== */}
      {dialog && (
        <CategoryDialog
          key={
            dialog.kind === "create"
              ? `create:${dialog.parentId ?? "root"}`
              : `${dialog.kind}:${dialog.category.id}`
          }
          mode={dialog}
          categories={categories}
          busy={dialogBusy}
          blocked={dialogBlocked}
          error={dialogError}
          onClose={closeDialog}
          onValueChange={() => setDialogError(null)}
          onSubmit={submitDialog}
        />
      )}
    </div>
  );
}
