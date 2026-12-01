"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  X,
} from "lucide-react";

import {
  attributeInputSchema,
  type AttributeInput,
} from "../schemas/attribute-schema";

import {
  countAffectedCategories,
  createAttributeFormDraft,
  isAttributeUnchanged,
  isChoiceAttributeKind,
  toAttributeInput,
  type AttributeFormDraft,
} from "../shared/lib/attribute-form";

import type {
  AttributeDialogProps,
  FieldErrors,
} from "./attribute-dialog-parts/attribute-dialog-types";

import {
  AttributeBasicFields,
} from "./attribute-dialog-parts/attribute-basic-fields";

import {
  AttributeChoicesFields,
} from "./attribute-dialog-parts/attribute-choices-fields";

import {
  AttributeUnitSettings,
} from "./attribute-dialog-parts/attribute-unit-settings";

import {
  AttributeImpactConfirmation,
} from "./attribute-dialog-parts/attribute-impact-confirmation";

export type {
  AttributeDialogMode,
} from "./attribute-dialog-parts/attribute-dialog-types";

export function AttributeDialog({
  mode,
  selectedCategoryId,
  categories,
  busy,
  blocked,
  error,
  errorField,
  onClose,
  onValueChange,
  onSubmit,
}: AttributeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const original =
    mode.kind === "edit" ? mode.attribute : null;

  const [draft, setDraft] =
    useState<AttributeFormDraft>(() =>
      createAttributeFormDraft(original),
    );

  const [confirmed, setConfirmed] = useState(false);

  const [fieldErrors, setFieldErrors] =
    useState<FieldErrors>({});

  const sourceCategoryId =
    original?.category_id ?? selectedCategoryId;

  const sourceCategory = categories.find(
    (category) => category.id === sourceCategoryId,
  );

  const sourceCategoryName =
    sourceCategory?.name ?? "دسته نامشخص";

  const inherited =
    original !== null &&
    original.category_id !== selectedCategoryId;

  const affectedCount = useMemo(
    () =>
      countAffectedCategories(
        sourceCategoryId,
        categories,
      ),
    [sourceCategoryId, categories],
  );

  const usesChoices = isChoiceAttributeKind(
    draft.kind,
  );

  const currentInput = toAttributeInput(
    selectedCategoryId,
    original,
    draft,
  );

  const parsedCurrentInput =
    attributeInputSchema.safeParse(currentInput);

  const unchanged =
    original !== null &&
    parsedCurrentInput.success &&
    isAttributeUnchanged(
      original,
      parsedCurrentInput.data,
    );

  const normalizedServerField = errorField
    ?.replace(/^body\./, "")
    .split(".")[0];

  function fieldError(
    field: keyof AttributeInput,
  ): string | null {
    if (fieldErrors[field]) {
      return fieldErrors[field] ?? null;
    }

    if (
      normalizedServerField === field &&
      error !== null
    ) {
      return error;
    }

    return null;
  }

  function changeDraft<
    K extends keyof AttributeFormDraft,
  >(
    field: K,
    value: AttributeFormDraft[K],
  ) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors({});

    onValueChange();
  }

  function changeChoice(
    index: number,
    value: string,
  ) {
    changeDraft(
      "choices",
      draft.choices.map((choice, choiceIndex) =>
        choiceIndex === index ? value : choice,
      ),
    );
  }

  function addChoice() {
    if (draft.choices.length >= 100) {
      return;
    }

    changeDraft("choices", [
      ...draft.choices,
      "",
    ]);
  }

  function removeChoice(index: number) {
    changeDraft(
      "choices",
      draft.choices.filter(
        (_, choiceIndex) => choiceIndex !== index,
      ),
    );
  }

  /*
   * The native dialog is opened after mounting.
   *
   * Do not call close() in effect cleanup.
   * This avoids the Strict Mode issue previously
   * encountered with the Brands dialog.
   */
  useEffect(() => {
    const element = dialogRef.current;

    if (!element || element.open) {
      return;
    }

    element.showModal();
  }, []);

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      busy ||
      blocked ||
      !confirmed ||
      unchanged
    ) {
      return;
    }

    const input = toAttributeInput(
      selectedCategoryId,
      original,
      draft,
    );

    const parsed =
      attributeInputSchema.safeParse(input);

    if (!parsed.success) {
      const errors: FieldErrors = {};

      for (const issue of parsed.error.issues) {
        const rawField = issue.path[0];

        if (
          typeof rawField !== "string" ||
          !(rawField in input)
        ) {
          continue;
        }

        const field =
          rawField as keyof AttributeInput;

        if (!errors[field]) {
          errors[field] = issue.message;
        }
      }

      setFieldErrors(errors);

      return;
    }

    if (
      original &&
      isAttributeUnchanged(
        original,
        parsed.data,
      )
    ) {
      return;
    }

    setFieldErrors({});

    void onSubmit(parsed.data);
  }

  const title =
    mode.kind === "create"
      ? "تعریف ویژگی جدید"
      : "ویرایش تعریف ویژگی";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="attribute-dialog-title"
      aria-describedby="attribute-dialog-description"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[min(96vw,680px)] max-w-none overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col"
      >
        <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <h2
            id="attribute-dialog-title"
            className="text-lg font-bold text-ink"
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="بستن پنجره ویژگی"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-50"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-6 px-5 py-6 sm:px-6">
          <p
            id="attribute-dialog-description"
            className="text-sm leading-7 text-muted"
          >
            {original
              ? `در حال ویرایش ویژگی «${original.label}» هستید.`
              : "ویژگی جدیدی برای دسته انتخاب‌شده تعریف کنید."}
          </p>

          {inherited && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
              <strong>ویژگی ارث‌رسیده</strong>

              <p className="mt-2">
                این ویژگی متعلق به دسته
                «{sourceCategoryName}» است.

                ویرایش آن، تعریف اصلی را تغییر
                می‌دهد و فقط مخصوص دسته فعلی نیست.
              </p>
            </div>
          )}

          <AttributeBasicFields
            draft={draft}
            original={original}
            sourceCategoryName={sourceCategoryName}
            busy={busy}
            blocked={blocked}
            fieldError={fieldError}
            changeDraft={changeDraft}
          />

          <AttributeChoicesFields
            draft={draft}
            usesChoices={usesChoices}
            busy={busy}
            blocked={blocked}
            fieldError={fieldError}
            addChoice={addChoice}
            changeChoice={changeChoice}
            removeChoice={removeChoice}
          />

          <AttributeUnitSettings
            draft={draft}
            busy={busy}
            blocked={blocked}
            fieldError={fieldError}
            changeDraft={changeDraft}
          />

          <AttributeImpactConfirmation
            draft={draft}
            sourceCategoryName={sourceCategoryName}
            affectedCount={affectedCount}
            confirmed={confirmed}
            busy={busy}
            blocked={blocked}
            setConfirmed={setConfirmed}
          />

          {error &&
            !normalizedServerField && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
              >
                {error}
              </div>
            )}

          {blocked && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
              نتیجه درخواست قطعی نیست یا نیاز
              به بازخوانی دارد. برای جلوگیری از
              اجرای دوباره ناخواسته، ارسال مجدد
              غیرفعال شده است.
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
              !confirmed
            }
            className="min-h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy
              ? "در حال پردازش..."
              : mode.kind === "create"
                ? "ایجاد ویژگی"
                : "ذخیره تغییرات"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
