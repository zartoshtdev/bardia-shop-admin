"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { X } from "lucide-react";

import {
  categoryDeleteInputSchema,
  categoryInputSchema,
  type Category,
  type CategoryInput,
} from "../schemas/category-schema";

import {
  buildCategoryTree,
  flattenCategoryTree,
  isEligibleCategoryParent,
} from "../shared/lib/category-tree";

export type CategoryDialogMode =
  | {
      kind: "create";
      parentId: string | null;
    }
  | {
      kind: "edit";
      category: Category;
    }
  | {
      kind: "delete";
      category: Category;
    };

export type CategoryDialogSubmission =
  | {
      kind: "save";
      input: CategoryInput;
    }
  | {
      kind: "delete";
      reason: string;
    };

type CategoryDialogProps = {
  mode: CategoryDialogMode;
  categories: readonly Category[];
  busy: boolean;
  blocked: boolean;
  error: string | null;
  onClose: () => void;
  onValueChange: () => void;
  onSubmit: (
    submission: CategoryDialogSubmission,
  ) => Promise<void>;
};

type FieldName =
  | "name"
  | "parent_id"
  | "position"
  | "reason";

type FieldErrors = Partial<
  Record<FieldName, string>
>;

const INPUT_CLASS =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-60";

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) =>
      String(digit.charCodeAt(0) - 0x06f0),
    )
    .replace(/[٠-٩]/g, (digit) =>
      String(digit.charCodeAt(0) - 0x0660),
    );
}

function parsePosition(value: string): number {
  const normalized = normalizeDigits(value.trim());

  if (!/^\d+$/.test(normalized)) {
    return Number.NaN;
  }

  return Number(normalized);
}

export function CategoryDialog({
  mode,
  categories,
  busy,
  blocked,
  error,
  onClose,
  onValueChange,
  onSubmit,
}: CategoryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const original =
    mode.kind === "edit" ? mode.category : null;

  const initialParentId =
    mode.kind === "create"
      ? mode.parentId
      : original?.parent_id ?? null;

  const [name, setName] = useState(
    original?.name ?? "",
  );

  const [parentValue, setParentValue] = useState(
    initialParentId ?? "",
  );

  const [positionValue, setPositionValue] = useState(
    String(original?.position ?? 0),
  );

  const [reason, setReason] = useState("");

  const [moveConfirmed, setMoveConfirmed] =
    useState(false);

  const [fieldErrors, setFieldErrors] =
    useState<FieldErrors>({});

  const isDelete = mode.kind === "delete";

  const movingCategoryId = original?.id ?? null;

  const parentId =
    parentValue === "" ? null : parentValue;

  const isMoving =
    original !== null &&
    parentId !== original.parent_id;

  const unchanged =
    original !== null &&
    name.trim() === original.name &&
    parentId === original.parent_id &&
    parsePosition(positionValue) ===
      original.position;

  const title =
    mode.kind === "create"
      ? mode.parentId === null
        ? "ایجاد دسته اصلی"
        : "ایجاد زیرشاخه"
      : mode.kind === "edit"
        ? "ویرایش دسته‌بندی"
        : "حذف دسته‌بندی";

  const availableParents = useMemo(() => {
    if (isDelete) {
      return [];
    }

    const expandedIds = new Set(
      categories.map((category) => category.id),
    );

    const tree = buildCategoryTree(categories);

    const rows = flattenCategoryTree(
      tree,
      expandedIds,
    );

    return rows.filter((row) =>
      isEligibleCategoryParent(
        categories,
        movingCategoryId,
        row.category.id,
      ),
    );
  }, [categories, isDelete, movingCategoryId]);

  /*
   * Important:
   * Do not close the dialog in the effect cleanup.
   * That previously caused an issue in React Strict Mode.
   */
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog || dialog.open) {
      return;
    }

    dialog.showModal();
  }, []);

  function clearError(field: FieldName) {
    setFieldErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    onValueChange();
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (busy || blocked || unchanged) {
      return;
    }

    if (isDelete) {
      const parsed =
        categoryDeleteInputSchema.safeParse({
          reason,
        });

      if (!parsed.success) {
        setFieldErrors({
          reason:
            parsed.error.issues[0]?.message ??
            "دلیل حذف معتبر نیست.",
        });

        return;
      }

      setFieldErrors({});

      void onSubmit({
        kind: "delete",
        reason: parsed.data.reason,
      });

      return;
    }

    const parsed = categoryInputSchema.safeParse({
      name,
      parent_id: parentId,
      position: parsePosition(positionValue),
    });

    if (!parsed.success) {
      const errors: FieldErrors = {};

      for (const issue of parsed.error.issues) {
        const field = issue.path[0];

        if (
          field === "name" ||
          field === "parent_id" ||
          field === "position"
        ) {
          if (!errors[field]) {
            errors[field] = issue.message;
          }
        }
      }

      setFieldErrors(errors);

      return;
    }

    if (
      !isEligibleCategoryParent(
        categories,
        movingCategoryId,
        parsed.data.parent_id,
      )
    ) {
      setFieldErrors({
        parent_id:
          "این دسته نمی‌تواند والد انتخاب‌شده را داشته باشد.",
      });

      return;
    }

    if (isMoving && !moveConfirmed) {
      return;
    }

    setFieldErrors({});

    void onSubmit({
      kind: "save",
      input: parsed.data,
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="category-dialog-title"
      aria-describedby="category-dialog-description"
      onClose={onClose}
      onCancel={(event) => {
        if (busy) {
          event.preventDefault();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,540px)] max-w-none overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col"
      >
        <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <h2
            id="category-dialog-title"
            className="text-lg font-bold text-ink"
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="بستن پنجره"
            className="flex size-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-50"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-5 px-5 py-6 sm:px-6">
          <p
            id="category-dialog-description"
            className="text-sm leading-7 text-muted"
          >
            {mode.kind === "create"
              ? "اطلاعات دسته‌بندی جدید را وارد کنید."
              : mode.kind === "edit"
                ? `اطلاعات دسته «${mode.category.name}» را ویرایش کنید.`
                : `آیا از حذف دسته «${mode.category.name}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`}
          </p>

          {isDelete ? (
            <>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
                دسته‌ای که زیرشاخه، محصول یا ویژگی
                تعریف‌شده مستقیم داشته باشد، قابل حذف
                نیست. حذف آبشاری انجام نمی‌شود.
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="category-delete-reason"
                  className="block text-sm font-semibold text-ink"
                >
                  دلیل حذف
                </label>

                <textarea
                  id="category-delete-reason"
                  autoFocus
                  rows={4}
                  maxLength={1000}
                  value={reason}
                  disabled={busy || blocked}
                  aria-invalid={Boolean(
                    fieldErrors.reason,
                  )}
                  aria-describedby={
                    fieldErrors.reason
                      ? "category-reason-error"
                      : undefined
                  }
                  onChange={(event) => {
                    setReason(event.target.value);
                    clearError("reason");
                  }}
                  placeholder="دلیل حذف این دسته را بنویسید..."
                  className={`${INPUT_CLASS} resize-y`}
                />

                {fieldErrors.reason && (
                  <p
                    id="category-reason-error"
                    role="alert"
                    className="text-sm text-red-700"
                  >
                    {fieldErrors.reason}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <label
                  htmlFor="category-name"
                  className="block text-sm font-semibold text-ink"
                >
                  نام دسته‌بندی
                </label>

                <input
                  id="category-name"
                  autoFocus
                  type="text"
                  maxLength={100}
                  value={name}
                  disabled={busy || blocked}
                  aria-invalid={Boolean(
                    fieldErrors.name,
                  )}
                  aria-describedby={
                    fieldErrors.name
                      ? "category-name-error"
                      : undefined
                  }
                  onChange={(event) => {
                    setName(event.target.value);
                    clearError("name");
                  }}
                  placeholder="مثلاً مراقبت پوست"
                  className={INPUT_CLASS}
                />

                {fieldErrors.name && (
                  <p
                    id="category-name-error"
                    role="alert"
                    className="text-sm text-red-700"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="category-parent"
                  className="block text-sm font-semibold text-ink"
                >
                  دسته والد
                </label>

                <select
                  id="category-parent"
                  value={parentValue}
                  disabled={busy || blocked}
                  aria-invalid={Boolean(
                    fieldErrors.parent_id,
                  )}
                  aria-describedby={
                    fieldErrors.parent_id
                      ? "category-parent-error"
                      : undefined
                  }
                  onChange={(event) => {
                    setParentValue(event.target.value);
                    setMoveConfirmed(false);
                    clearError("parent_id");
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="">
                    بدون والد — دسته اصلی
                  </option>

                  {availableParents.map((row) => (
                    <option
                      key={row.category.id}
                      value={row.category.id}
                    >
                      {`${"— ".repeat(
                        Math.min(row.depth, 8),
                      )}${row.category.name}`}
                    </option>
                  ))}
                </select>

                <p className="text-xs leading-6 text-muted">
                  خود دسته و نوادگانش به‌عنوان والد
                  قابل انتخاب نیستند. محدودیت‌های
                  مربوط به محصولات و ویژگی‌ها هنگام
                  ذخیره در بک‌اند بررسی می‌شوند.
                </p>

                {fieldErrors.parent_id && (
                  <p
                    id="category-parent-error"
                    role="alert"
                    className="text-sm text-red-700"
                  >
                    {fieldErrors.parent_id}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="category-position"
                  className="block text-sm font-semibold text-ink"
                >
                  ترتیب نمایش
                </label>

                <input
                  id="category-position"
                  type="text"
                  inputMode="numeric"
                  value={positionValue}
                  disabled={busy || blocked}
                  aria-invalid={Boolean(
                    fieldErrors.position,
                  )}
                  aria-describedby={
                    fieldErrors.position
                      ? "category-position-error"
                      : undefined
                  }
                  onChange={(event) => {
                    setPositionValue(event.target.value);
                    clearError("position");
                  }}
                  placeholder="۰"
                  className={INPUT_CLASS}
                />

                <p className="text-xs text-muted">
                  عدد صحیح بین ۰ تا ۱۰۰۰۰. اعداد
                  فارسی نیز پذیرفته می‌شوند.
                </p>

                {fieldErrors.position && (
                  <p
                    id="category-position-error"
                    role="alert"
                    className="text-sm text-red-700"
                  >
                    {fieldErrors.position}
                  </p>
                )}
              </div>

              {isMoving && (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm leading-7 text-amber-900">
                    <strong>
                      هشدار جابه‌جایی دسته‌بندی
                    </strong>
                    <br />
                    تغییر والد ممکن است ویژگی‌های
                    ارث‌رسیده این دسته، فرزندان و
                    سازگاری محصولات را تحت تأثیر
                    قرار دهد. در صورت ناسازگاری،
                    بک‌اند عملیات را رد می‌کند.
                  </p>

                  <label className="flex cursor-pointer items-start gap-3 text-sm leading-7 text-amber-950">
                    <input
                      type="checkbox"
                      checked={moveConfirmed}
                      disabled={busy || blocked}
                      onChange={(event) => {
                        setMoveConfirmed(
                          event.target.checked,
                        );
                        onValueChange();
                      }}
                      className="mt-1 size-4 accent-amber-700"
                    />

                    <span>
                      از تأثیر احتمالی جابه‌جایی
                      آگاه هستم و می‌خواهم عملیات
                      بررسی و انجام شود.
                    </span>
                  </label>
                </div>
              )}

              {unchanged && (
                <p className="text-sm text-muted">
                  هنوز تغییری برای ذخیره ایجاد نشده است.
                </p>
              )}
            </>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
            >
              {error}
            </div>
          )}

          {blocked && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
              قبل از تلاش مجدد باید وضعیت تازه
              داده‌ها از سرور دریافت شود. برای
              جلوگیری از اجرای تکراری ناخواسته،
              ارسال مجدد غیرفعال شده است.
            </div>
          )}
        </div>

        <footer className="flex flex-wrap justify-end gap-3 border-t border-border px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-11 rounded-xl border border-border px-5 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:opacity-50"
          >
            {blocked
              ? "بستن و بازخوانی"
              : "انصراف"}
          </button>

          <button
            type="submit"
            disabled={
              busy ||
              blocked ||
              unchanged ||
              (isMoving && !moveConfirmed)
            }
            className={[
              "min-h-11 rounded-xl px-5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              isDelete
                ? "bg-red-700 hover:bg-red-800"
                : "bg-brand hover:bg-brand/90",
            ].join(" ")}
          >
            {busy
              ? "در حال پردازش..."
              : mode.kind === "create"
                ? "ایجاد دسته"
                : mode.kind === "edit"
                  ? isMoving
                    ? "تأیید و جابه‌جایی"
                    : "ذخیره تغییرات"
                  : "تأیید حذف"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}