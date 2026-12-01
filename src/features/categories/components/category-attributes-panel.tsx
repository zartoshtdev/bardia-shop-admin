"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  Pencil,
  Plus,
  RefreshCw,
  Tags,
} from "lucide-react";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  createAttribute,
  getEffectiveCategoryAttributes,
  updateAttribute,
} from "@/features/attributes/api/attributes-api";

import type {
  AttributeDefinition,
  AttributeInput,
} from "@/features/attributes/schemas/attribute-schema";

import {
  AttributeDialog,
  type AttributeDialogMode,
} from "@/features/attributes/components/attribute-dialog";

import type { Category } from "../schemas/category-schema";

type CategoryAttributesPanelProps = {
  categoryId: string;
  categories: readonly Category[];
};

type Notice = {
  kind: "success" | "warning";
  text: string;
};

const KIND_LABELS: Record<
  AttributeDefinition["kind"],
  string
> = {
  text: "متنی",
  number: "عددی",
  boolean: "بله / خیر",
  select: "انتخابی",
  multiselect: "چندانتخابی",
};

function getAttributeErrorMessage(
  error: unknown,
): string {
  if (!(error instanceof ApiError)) {
    return "در ارتباط با سرور مشکلی رخ داده است.";
  }

  if (error.status === 401) {
    return "نشست مدیر معتبر نیست. دوباره وارد حساب شوید.";
  }

  if (error.status === 429) {
    return "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.";
  }

  if (error.code === "DUPLICATE") {
    return "مقدار واردشده تکراری است.";
  }

  if (
    error.message.includes(
      "This key is already defined in the category hierarchy",
    )
  ) {
    return "این کلید فنی قبلاً در مسیر دسته‌بندی یا زیرشاخه‌های آن تعریف شده است.";
  }

  if (
    error.message.includes(
      "Attribute key and category are immutable",
    )
  ) {
    return "کلید فنی و دسته مبدأ ویژگی بعد از ایجاد قابل تغییر نیستند.";
  }

  if (
    error.message.includes(
      "A SKU option must have one value",
    )
  ) {
    return "ویژگی مخصوص تنوع نمی‌تواند چندانتخابی باشد.";
  }

  if (
    error.message.includes("Duplicate choices")
  ) {
    return "گزینه‌های تکراری مجاز نیستند.";
  }

  if (
    error.message.includes("Choices required")
  ) {
    return "برای نوع انتخابی حداقل یک گزینه لازم است.";
  }

  if (
    error.message.includes(
      "Incompatible attribute value",
    ) ||
    error.message.includes("Unknown attribute") ||
    error.message.includes("Missing attribute")
  ) {
    return "این تغییر با اطلاعات محصولات موجود سازگار نیست. عملیات ذخیره نشد.";
  }

  if (error.code === "RETRY") {
    return "تداخل هم‌زمان رخ داده است. قبل از اقدام بعدی، اطلاعات را دوباره دریافت کنید.";
  }

  if (error.status === 404) {
    return "تعریف ویژگی دیگر وجود ندارد. اطلاعات را بازخوانی کنید.";
  }

  if (
    typeof error.status === "number" &&
    error.status >= 500
  ) {
    return "در پردازش درخواست مشکلی رخ داده است. وضعیت اطلاعات را بازخوانی کنید.";
  }

  if (error.status === null) {
    return "نتیجه درخواست مشخص نیست. ابتدا وضعیت فعلی ویژگی‌ها را از سرور دریافت کنید.";
  }

  return error.message;
}

function requiresReconciliation(
  error: unknown,
): boolean {
  if (!(error instanceof ApiError)) {
    return true;
  }

  if (error.status === null) {
    return true;
  }

  return (
    error.status >= 500 ||
    error.code === "RETRY"
  );
}

type AttributeCardProps = {
  attribute: AttributeDefinition;
  selectedCategoryId: string;
  sourceName: string;
  canEdit: boolean;
  onEdit: (
    attribute: AttributeDefinition,
  ) => void;
};

function AttributeCard({
  attribute,
  selectedCategoryId,
  sourceName,
  canEdit,
  onEdit,
}: AttributeCardProps) {
  const inherited =
    attribute.category_id !== selectedCategoryId;

  return (
    <article className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h4 className="font-semibold text-ink">
            {attribute.label}
          </h4>

          <p
            dir="ltr"
            className="break-all text-left font-mono text-xs text-muted"
          >
            {attribute.key}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span
            className={[
              "rounded-lg px-2 py-1 text-xs",
              attribute.active
                ? "bg-emerald-50 text-emerald-800"
                : "bg-slate-100 text-slate-700",
            ].join(" ")}
          >
            {attribute.active
              ? "فعال"
              : "غیرفعال"}
          </span>

          {attribute.required && (
            <span className="rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-800">
              اجباری
            </span>
          )}

          {attribute.is_variant && (
            <span className="rounded-lg bg-purple-50 px-2 py-1 text-xs text-purple-800">
              مخصوص تنوع
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 text-xs leading-6 text-muted">
        <p>
          نوع:{" "}
          <span className="font-medium text-ink">
            {KIND_LABELS[attribute.kind]}
          </span>
        </p>

        <p>
          مبدأ:{" "}
          <span className="font-medium text-ink">
            {inherited
              ? `ارث‌رسیده از «${sourceName}»`
              : "تعریف‌شده در همین دسته"}
          </span>
        </p>

        {attribute.unit && (
          <p>واحد: {attribute.unit}</p>
        )}

        {attribute.choices.length > 0 && (
          <p>
            گزینه‌ها:{" "}
            {attribute.choices
              .slice(0, 5)
              .join("، ")}

            {attribute.choices.length > 5 &&
              ` و ${attribute.choices.length - 5} گزینه دیگر`}
          </p>
        )}

        <p>
          {attribute.filterable
            ? "قابل فیلتر"
            : "غیرقابل‌فیلتر"}
        </p>
      </div>

      <div className="border-t border-border pt-3">
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => onEdit(attribute)}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Pencil
            size={15}
            aria-hidden="true"
          />

          ویرایش / بازنشسته‌کردن
        </button>
      </div>
    </article>
  );
}

export function CategoryAttributesPanel({
  categoryId,
  categories,
}: CategoryAttributesPanelProps) {
  const [attributes, setAttributes] = useState<
    AttributeDefinition[]
  >([]);

  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] = useState<
    string | null
  >(null);

  const [notice, setNotice] = useState<
    Notice | null
  >(null);

  const [dialog, setDialog] = useState<
    AttributeDialogMode | null
  >(null);

  const [dialogBusy, setDialogBusy] = useState(false);

  const [dialogBlocked, setDialogBlocked] =
    useState(false);

  const [dialogError, setDialogError] = useState<
    string | null
  >(null);

  const [dialogErrorField, setDialogErrorField] =
    useState<string | null>(null);

  const requestGeneration = useRef(0);

  const mutationInProgress = useRef(false);

  const categoryNames = useMemo(
    () =>
      new Map(
        categories.map((category) => [
          category.id,
          category.name,
        ]),
      ),
    [categories],
  );

  /*
   * A newer request invalidates an older response.
   * This also works correctly with React Strict Mode.
   */
  const reloadAttributes = useCallback(
    async (): Promise<boolean> => {
      const generation =
        ++requestGeneration.current;

      setLoading(true);

      try {
        const result =
          await getEffectiveCategoryAttributes(
            categoryId,
          );

        if (
          generation !==
          requestGeneration.current
        ) {
          return false;
        }

        setAttributes(result);
        setLoadError(null);

        return true;
      } catch (error) {
        if (
          generation !==
          requestGeneration.current
        ) {
          return false;
        }

        setLoadError(
          getAttributeErrorMessage(error),
        );

        return false;
      } finally {
        if (
          generation ===
          requestGeneration.current
        ) {
          setLoading(false);
        }
      }
    },
    [categoryId],
  );

  useEffect(() => {
    void reloadAttributes();

    return () => {
      requestGeneration.current += 1;
    };
  }, [reloadAttributes]);

  const directAttributes = attributes.filter(
    (attribute) =>
      attribute.category_id === categoryId,
  );

  const inheritedAttributes = attributes.filter(
    (attribute) =>
      attribute.category_id !== categoryId,
  );

  const selectedCategoryExists =
    categoryNames.has(categoryId);

  const canMutate =
    selectedCategoryExists &&
    !loading &&
    loadError === null &&
    !dialogBusy;

  function openCreateDialog() {
    if (
      !canMutate ||
      mutationInProgress.current
    ) {
      return;
    }

    setDialog({
      kind: "create",
    });

    setDialogError(null);
    setDialogErrorField(null);
    setDialogBlocked(false);
    setNotice(null);
  }

  function openEditDialog(
    attribute: AttributeDefinition,
  ) {
    if (
      !canMutate ||
      mutationInProgress.current ||
      !categoryNames.has(attribute.category_id)
    ) {
      return;
    }

    setDialog({
      kind: "edit",
      attribute,
    });

    setDialogError(null);
    setDialogErrorField(null);
    setDialogBlocked(false);
    setNotice(null);
  }

  function closeDialog() {
    if (mutationInProgress.current) {
      return;
    }

    const mustReload = dialogBlocked;

    setDialog(null);
    setDialogError(null);
    setDialogErrorField(null);
    setDialogBlocked(false);

    if (mustReload) {
      void reloadAttributes();
    }
  }

  async function submitAttribute(
    input: AttributeInput,
  ): Promise<void> {
    if (
      !dialog ||
      dialogBlocked ||
      mutationInProgress.current
    ) {
      return;
    }

    const currentDialog = dialog;

    mutationInProgress.current = true;

    setDialogBusy(true);
    setDialogError(null);
    setDialogErrorField(null);

    try {
      if (currentDialog.kind === "create") {
        await createAttribute(input);
      } else {
        await updateAttribute(
          currentDialog.attribute.id,
          input,
        );
      }
    } catch (error) {
      setDialogError(
        getAttributeErrorMessage(error),
      );

      setDialogErrorField(
        error instanceof ApiError
          ? error.field
          : null,
      );

      setDialogBlocked(
        requiresReconciliation(error),
      );

      return;
    } finally {
      mutationInProgress.current = false;
      setDialogBusy(false);
    }

    /*
     * Never optimistically change inherited attributes.
     * Reload the effective definitions after server success.
     */
    setDialog(null);

    setNotice({
      kind: "success",
      text:
        currentDialog.kind === "create"
          ? "ویژگی جدید با موفقیت تعریف شد."
          : "تغییرات ویژگی با موفقیت ذخیره شد.",
    });

    const refreshed = await reloadAttributes();

    if (!refreshed) {
      setNotice({
        kind: "warning",
        text:
          "عملیات توسط سرور تأیید شد، اما دریافت ویژگی‌های تازه موفق نبود. تا بازخوانی موفق، تغییر جدیدی انجام ندهید.",
      });
    }
  }

  function renderCards(
    items: AttributeDefinition[],
  ) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((attribute) => (
          <AttributeCard
            key={attribute.id}
            attribute={attribute}
            selectedCategoryId={categoryId}
            sourceName={
              categoryNames.get(
                attribute.category_id,
              ) ?? "دسته نامشخص"
            }
            canEdit={
              canMutate &&
              categoryNames.has(
                attribute.category_id,
              )
            }
            onEdit={openEditDialog}
          />
        ))}
      </div>
    );
  }

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <Tags
              size={20}
              aria-hidden="true"
            />
          </span>

          <div>
            <h3 className="font-bold text-ink">
              ویژگی‌های دسته‌بندی
            </h3>

            <p className="text-xs leading-6 text-muted">
              تعریف، ویرایش و مدیریت ویژگی‌های
              مستقیم و ارث‌رسیده
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={
              loading ||
              dialogBusy
            }
            onClick={() => {
              setNotice(null);
              void reloadAttributes();
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              aria-hidden="true"
              className={
                loading ? "animate-spin" : ""
              }
            />

            بازخوانی
          </button>

          <button
            type="button"
            disabled={!canMutate}
            onClick={openCreateDialog}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand/90 disabled:opacity-50"
          >
            <Plus
              size={16}
              aria-hidden="true"
            />

            تعریف ویژگی
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className={[
            "rounded-xl border p-4 text-sm leading-7",
            notice.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-amber-200 bg-amber-50 text-amber-900",
          ].join(" ")}
        >
          {notice.text}
        </div>
      )}

      {loading ? (
        <p
          role="status"
          className="py-8 text-center text-sm text-muted"
        >
          در حال دریافت ویژگی‌ها...
        </p>
      ) : loadError ? (
        <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p
            role="alert"
            className="flex items-center gap-2 text-sm leading-7 text-red-800"
          >
            <AlertCircle
              size={18}
              aria-hidden="true"
            />

            {loadError}
          </p>

          <button
            type="button"
            onClick={() =>
              void reloadAttributes()
            }
            className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm text-red-800"
          >
            تلاش دوباره
          </button>
        </div>
      ) : attributes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-canvas p-8 text-center">
          <p className="text-sm leading-7 text-muted">
            هنوز ویژگی مستقیمی یا ارث‌رسیده‌ای
            برای این دسته وجود ندارد.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {directAttributes.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-bold text-ink">
                  ویژگی‌های مستقیم
                </h4>

                <span className="text-xs text-muted">
                  {directAttributes.length.toLocaleString(
                    "fa-IR",
                  )}
                </span>
              </div>

              {renderCards(directAttributes)}
            </div>
          )}

          {inheritedAttributes.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-bold text-ink">
                  ویژگی‌های ارث‌رسیده
                </h4>

                <span className="text-xs text-muted">
                  {inheritedAttributes.length.toLocaleString(
                    "fa-IR",
                  )}
                </span>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900">
                ویرایش این ویژگی‌ها روی تعریف
                اصلی در دسته مبدأ انجام می‌شود و
                ممکن است بر شاخه‌های دیگر نیز
                تأثیر بگذارد.
              </div>

              {renderCards(inheritedAttributes)}
            </div>
          )}
        </div>
      )}

      <p className="border-t border-border pt-4 text-xs leading-6 text-muted">
        ویژگی غیرفعال همچنان در این فهرست
        نمایش داده می‌شود. حذف فیزیکی ویژگی
        پشتیبانی نمی‌شود؛ برای بازنشسته‌کردن،
        ویژگی را ویرایش و گزینه «فعال» را
        غیرفعال کنید.
      </p>

      {dialog && (
        <AttributeDialog
          key={
            dialog.kind === "create"
              ? `create:${categoryId}`
              : `edit:${dialog.attribute.id}`
          }
          mode={dialog}
          selectedCategoryId={categoryId}
          categories={categories}
          busy={dialogBusy}
          blocked={dialogBlocked}
          error={dialogError}
          errorField={dialogErrorField}
          onClose={closeDialog}
          onValueChange={() => {
            setDialogError(null);
            setDialogErrorField(null);
          }}
          onSubmit={submitAttribute}
        />
      )}
    </section>
  );
}