"use client";

import { useState } from "react";

type Props = {
  before: unknown;
  after: unknown;
  labels?: Record<string, string>;
  action?: string;
  hideWhenEmpty?: boolean;
  creationFallbackMessage?: string;
};

type Row = {
  key: string;
  label: string;
  before: string;
  after: string;
};

const fa = new Intl.NumberFormat("fa-IR");

const names: Record<string, string> = {
  title: "عنوان",
  article_title: "عنوان مقاله",
  name: "نام",
  product_name: "نام محصول",
  category_name: "نام دسته‌بندی",
  display_name: "نام نمایشی",
  label: "نام ویژگی",

  status: "وضعیت",
  state: "وضعیت",
  active: "فعال بودن",
  is_active: "فعال بودن",

  quantity: "تعداد",
  qty: "تعداد",
  stock: "موجودی",
  on_hand: "موجودی",
  available: "موجودی قابل عرضه",
  held: "موجودی رزروشده",
  committed: "موجودی تعهدشده",

  price: "قیمت",
  price_toman: "قیمت",
  total: "مبلغ کل",

  sort_order: "ترتیب نمایش",

  description: "توضیحات",
  reason: "دلیل",
  sku: "کد کالا",
  published_at: "تاریخ انتشار",
  expires_on: "تاریخ انقضا",
  tracking_code: "کد رهگیری",
};

const statuses: Record<string, string> = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  archived: "بایگانی‌شده",
  active: "فعال",
  inactive: "غیرفعال",
  pending: "در انتظار",
  processing: "در حال پردازش",
  completed: "تکمیل‌شده",
  cancelled: "لغوشده",
  canceled: "لغوشده",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  approved: "تأییدشده",
  rejected: "ردشده",
  failed: "ناموفق",
};

const hidden =
  /^(?:id|_id|.*_id|.*Id|uuid|position|index|image|images|image_url|thumbnail|cover|cover_url|avatar|.*_at|.*At|metadata|meta|payload|operation_id|request_id|trace_id|version)$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function same(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) {
    return true;
  }

  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => same(item, right[index]));
  }

  if (isRecord(left) && isRecord(right)) {
    const keys = Object.keys(left);

    return (
      keys.length === Object.keys(right).length &&
      keys.every(
        (key) => Object.prototype.hasOwnProperty.call(right, key) && same(left[key], right[key]),
      )
    );
  }

  return false;
}

function display(value: unknown, key?: string): string | null {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "boolean") {
    if (key === "active" || key === "is_active") {
      return value ? "فعال" : "غیرفعال";
    }

    return value ? "بله" : "خیر";
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return fa.format(value);
  }

  if (typeof value === "string") {
    const text = value.trim();

    if (!text) {
      return "—";
    }

    if (key === "status" || key === "state") {
      return statuses[text.toLowerCase()] ?? text;
    }

    return text;
  }

  return null;
}

function mainField(
  value: unknown,
  depth = 0,
): {
  key: string;
  value: string;
} | null {
  if (!isRecord(value) || depth > 4) {
    return null;
  }

  const candidates = [
    "title",
    "name",
    "article_title",
    "product_name",
    "category_name",
    "display_name",
    "label",
  ];

  for (const key of candidates) {
    const exists = Object.prototype.hasOwnProperty.call(value, key);

    if (!exists) {
      continue;
    }

    const shown = display(value[key], key);

    if (shown !== null && shown !== "—") {
      return {
        key,
        value: shown,
      };
    }
  }

  const containers = ["data", "snapshot", "entity", "article", "product", "category", "record"];

  for (const key of containers) {
    const found = mainField(value[key], depth + 1);

    if (found) {
      return found;
    }
  }

  return null;
}

const createAction = /(?:^|[._-])(created|create|generated|generate|added|inserted)$/i;

const deleteAction = /(?:^|[._-])(deleted|delete|removed|remove)$/i;

function buildRows(
  before: unknown,
  after: unknown,
  labels: Record<string, string>,
  action?: string,
) {
  const created =
    Boolean(action && createAction.test(action)) || (!action && before == null && after != null);

  const deleted =
    Boolean(action && deleteAction.test(action)) || (!action && after == null && before != null);

  const rows: Row[] = [];

  // Creation and deletion: show the primary name only.

  if (created || deleted) {
    const primary = mainField(created ? after : before);

    if (primary) {
      rows.push({
        key: primary.key,
        label: labels[primary.key] ?? names[primary.key] ?? "نام",

        before: created ? "—" : primary.value,

        after: created ? primary.value : "—",
      });
    }
  }

  // Updates: compare only this event's own snapshots.

  if (!rows.length && !created && !deleted) {
    if (!isRecord(before) && !isRecord(after)) {
      const oldText = display(before);
      const newText = display(after);

      if (oldText !== null && newText !== null && oldText !== newText) {
        rows.push({
          key: "value",
          label: "مقدار",
          before: oldText,
          after: newText,
        });
      }
    }

    function walk(oldValue: unknown, newValue: unknown, path: string[], depth: number) {
      if (same(oldValue, newValue) || rows.length >= 40) {
        return;
      }

      if (isRecord(oldValue) && isRecord(newValue) && depth < 6) {
        const keys = new Set([...Object.keys(oldValue), ...Object.keys(newValue)]);

        for (const key of keys) {
          if (hidden.test(key)) {
            continue;
          }

          walk(oldValue[key], newValue[key], [...path, key], depth + 1);
        }

        return;
      }

      const key = path[path.length - 1];

      if (!key || hidden.test(key)) {
        return;
      }

      const oldText = display(oldValue, key);

      const newText = display(newValue, key);

      if (oldText === null || newText === null) {
        return;
      }

      const label = labels[key] ?? names[key];

      // Do not expose unknown technical fields.

      if (!label) {
        return;
      }

      rows.push({
        key: path.join("."),
        label,
        before: oldText,
        after: newText,
      });
    }

    if (!rows.length) {
      walk(before, after, [], 0);
    }
  }

  return {
    rows,
    created,
    deleted,
  };
}

export function AuditChanges({
  before,
  after,
  labels = {},
  action,
  hideWhenEmpty = false,
  creationFallbackMessage,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const result = buildRows(before, after, labels, action);

  if (hideWhenEmpty && result.rows.length === 0) {
    return null;
  }

  const title = result.created ? "ایجاد" : result.deleted ? "حذف" : "تغییرات ثبت‌شده";

  const visible = expanded ? result.rows : result.rows.slice(0, 8);

  return (
    <section dir="rtl" className="space-y-3">
      <h4 className="text-sm font-semibold text-ink">{title}</h4>

      {result.rows.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="grid grid-cols-3 gap-3 bg-canvas px-4 py-3 text-xs font-semibold text-muted">
            <span>مشخصه</span>
            <span>قبل</span>
            <span>بعد</span>
          </div>

          {visible.map((row) => (
            <div
              key={row.key}
              className="grid grid-cols-3 gap-3 border-t border-border px-4 py-3 text-sm"
            >
              <span className="min-w-0 break-words font-medium text-ink">{row.label}</span>

              <span dir="auto" className="min-w-0 break-words text-muted">
                {row.before}
              </span>

              <span dir="auto" className="min-w-0 break-words font-medium text-ink">
                {row.after}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-canvas px-4 py-3 text-sm text-muted">
          {result.created
            ? (creationFallbackMessage ??
              "ایجاد مورد ثبت شده است؛ نام آن در اطلاعات این رویداد موجود نیست.")
            : result.deleted
              ? "حذف مورد ثبت شده است؛ نام آن در اطلاعات این رویداد موجود نیست."
              : before == null && after == null
                ? "مقادیر قبل و بعد برای این عملیات ثبت نشده‌اند."
                : "جزئیات قابل نمایش این عملیات در داده‌های تاریخچه موجود نیست."}
        </div>
      )}

      {result.rows.length > 8 && (
        <button
          type="button"
          className="rounded-lg border border-border px-3 py-2 text-xs text-brand"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "نمایش کمتر" : `نمایش ${fa.format(result.rows.length - 8)} مورد دیگر`}
        </button>
      )}
    </section>
  );
}
