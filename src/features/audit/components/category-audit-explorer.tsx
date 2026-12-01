"use client";

import { useEffect, useMemo, useState } from "react";

import { History, RefreshCw } from "lucide-react";

import { useWorkspaceListState } from "@/features/admin-shell/shared/lib/workspace-list-state";

import { getCategories } from "@/features/categories/api/categories-api";

import type { Category } from "@/features/categories/schemas/category-schema";

import { getEffectiveCategoryAttributes } from "@/features/attributes/api/attributes-api";

import type { AttributeDefinition } from "@/features/attributes/schemas/attribute-schema";

import { ProductSearchableSelect } from "@/features/products/components/product-searchable-select";

import { AuditTimeline } from "./audit-timeline";

type HistoryMode = "categories" | "attribute";

const SELECT_CLASS =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-50";

function getCategoryPath(category: Category, byId: ReadonlyMap<string, Category>): string {
  const names: string[] = [];
  const visited = new Set<string>();

  let current: Category | undefined = category;

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    names.push(current.name);

    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }

  return names.reverse().join(" / ");
}

export function CategoryAuditExplorer() {
  const [categories, setCategories] = useState<Category[]>([]);

  const [attributes, setAttributes] = useState<AttributeDefinition[]>([]);

  const [mode, setMode] = useWorkspaceListState<HistoryMode>(
    "audit:category-history:mode",
    "categories",
  );

  const [categoryId, setCategoryId] = useWorkspaceListState("audit:category-history:category", "");

  const [attributeId, setAttributeId] = useWorkspaceListState(
    "audit:category-history:attribute",
    "",
  );

  const [loadingCategories, setLoadingCategories] = useState(true);

  const [loadingAttributes, setLoadingAttributes] = useState(false);

  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [attributeError, setAttributeError] = useState<string | null>(null);

  const [revision, setRevision] = useState(0);

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  useEffect(() => {
    let active = true;

    setLoadingCategories(true);
    setCategoryError(null);

    void getCategories()
      .then((items) => {
        if (!active) {
          return;
        }

        setCategories(items);

        setCategoryId((previous) => {
          const exists = items.some((category) => category.id === previous);

          return exists ? previous : "";
        });
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setCategoryError("دریافت فهرست دسته‌بندی‌ها ناموفق بود.");
      })
      .finally(() => {
        if (active) {
          setLoadingCategories(false);
        }
      });

    return () => {
      active = false;
    };
  }, [revision]);

  useEffect(() => {
    if (mode !== "attribute" || categoryId === "") {
      return;
    }

    let active = true;

    setLoadingAttributes(true);
    setAttributeError(null);

    void getEffectiveCategoryAttributes(categoryId)
      .then((items) => {
        if (!active) {
          return;
        }

        setAttributes(items);

        setAttributeId((previous) => {
          const exists = items.some((attribute) => attribute.id === previous);

          return exists ? previous : "";
        });
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setAttributeError("دریافت ویژگی‌های این دسته ناموفق بود.");
      })
      .finally(() => {
        if (active) {
          setLoadingAttributes(false);
        }
      });

    return () => {
      active = false;
    };
  }, [mode, categoryId, revision]);

  const categoryOptions = useMemo(
    () =>
      categories.map((category) => ({
        id: category.id,
        label: getCategoryPath(category, categoriesById),
      })),
    [categories, categoriesById],
  );

  const attributeOptions = useMemo(
    () =>
      attributes.map((attribute) => ({
        id: attribute.id,
        label: `${attribute.label} — ${
          categoriesById.get(attribute.category_id)?.name ?? "مبدأ نامشخص"
        }`,
      })),
    [attributes, categoriesById],
  );

  const selectedEntityId = useMemo(() => {
    if (mode === "categories") {
      return categoryId || null;
    }

    const attributeExists = attributes.some((attribute) => attribute.id === attributeId);

    return attributeExists ? attributeId : null;
  }, [mode, categoryId, attributeId, attributes]);

  const loadingLookup =
    loadingCategories || (mode === "attribute" && categoryId !== "" && loadingAttributes);

  const lookupError = categoryError || (mode === "attribute" ? attributeError : null);

  function changeHistoryMode(nextMode: HistoryMode) {
    setMode(nextMode);

    setAttributeId("");
    setAttributes([]);
    setAttributeError(null);
  }

  function refreshHistory() {
    setRevision((current) => current + 1);
  }

  return (
    <section className="space-y-6 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <History size={21} aria-hidden="true" />
          </span>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-ink">تاریخچه تغییرات</h2>

            <p className="text-sm leading-7 text-muted">
              تاریخچه تغییرات دسته‌بندی‌ها و ویژگی‌های موجود را مشاهده کنید.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={refreshHistory}
          disabled={loadingCategories}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-ink transition-colors hover:bg-canvas disabled:opacity-50"
        >
          <RefreshCw size={15} aria-hidden="true" />
          بازخوانی
        </button>
      </header>

      <div className="space-y-2">
        <label htmlFor="audit-mode" className="block text-sm font-semibold text-ink">
          نوع تاریخچه
        </label>
        <select
          id="audit-mode"
          value={mode}
          onChange={(event) => changeHistoryMode(event.target.value as HistoryMode)}
          className={SELECT_CLASS}
        >
          <option value="categories">تغییرات دسته‌بندی</option>
          <option value="attribute">تغییرات ویژگی</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="audit-category" className="block text-sm font-semibold text-ink">
            دسته‌بندی
          </label>
          <ProductSearchableSelect
            id="audit-category"
            value={categoryId}
            options={categoryOptions}
            emptyLabel="انتخاب دسته‌بندی..."
            placeholder="جست‌وجوی نام یا مسیر دسته‌بندی..."
            disabled={loadingCategories || categoryError !== null}
            onChange={(nextId) => {
              setCategoryId(nextId);
              setAttributeId("");
              setAttributes([]);
              setAttributeError(null);
            }}
          />
        </div>

        {mode === "attribute" && (
          <div className="space-y-2">
            <label htmlFor="audit-attribute" className="block text-sm font-semibold text-ink">
              ویژگی
            </label>
            <ProductSearchableSelect
              id="audit-attribute"
              value={attributeId}
              options={attributeOptions}
              emptyLabel="انتخاب ویژگی..."
              placeholder="جست‌وجوی نام ویژگی..."
              disabled={!categoryId || loadingAttributes || attributeError !== null}
              onChange={setAttributeId}
            />
          </div>
        )}
      </div>

      {loadingLookup && (
        <p role="status" className="text-sm text-muted">
          در حال دریافت اطلاعات...
        </p>
      )}

      {lookupError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
        >
          {lookupError}
        </div>
      )}

      {selectedEntityId && !loadingLookup && !lookupError ? (
        <div className="border-t border-border pt-6">
          <AuditTimeline
            key={`${mode}:${selectedEntityId}:${revision}`}
            entity={mode}
            entityId={selectedEntityId}
          />
        </div>
      ) : (
        !loadingLookup &&
        !lookupError && (
          <div className="rounded-xl border border-dashed border-border bg-canvas p-8 text-center text-sm leading-7 text-muted">
            {mode === "categories"
              ? "برای مشاهده تاریخچه، یک دسته‌بندی انتخاب کنید."
              : "ابتدا دسته‌بندی و سپس ویژگی موردنظر را انتخاب کنید."}
          </div>
        )
      )}
    </section>
  );
}
