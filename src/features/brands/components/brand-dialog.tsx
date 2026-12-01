"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { X } from "lucide-react";

import {
  brandDeleteInputSchema,
  brandNameInputSchema,
  type Brand,
} from "../schemas/brand-schema";

export type BrandDialogMode =
  | {
      kind: "create";
    }
  | {
      kind: "edit";
      brand: Brand;
    }
  | {
      kind: "delete";
      brand: Brand;
    };

type BrandDialogProps = {
  mode: BrandDialogMode;
  busy: boolean;
  blocked: boolean;
  error: string | null;
  onClose: () => void;
  onValueChange: () => void;
  onSubmit: (value: string) => Promise<void>;
};

export function BrandDialog({
  mode,
  busy,
  blocked,
  error,
  onClose,
  onValueChange,
  onSubmit,
}: BrandDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [value, setValue] = useState(
    mode.kind === "edit" ? mode.brand.name : "",
  );

  const [validationError, setValidationError] = useState<
    string | null
  >(null);

  const isDelete = mode.kind === "delete";

  const title =
    mode.kind === "create"
      ? "ایجاد برند جدید"
      : mode.kind === "edit"
        ? "ویرایش برند"
        : "حذف برند";

  const unchanged =
    mode.kind === "edit" &&
    value.trim() === mode.brand.name;

  /**
   * Open the native dialog after mounting.
   *
   * Do not call dialog.close() in the effect cleanup.
   * React Strict Mode can replay effects during development,
   * and a cleanup-triggered close event may dismiss the dialog.
   *
   * Unmounting the element removes it from the browser's
   * modal top layer automatically.
   */
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog || dialog.open) {
      return;
    }

    dialog.showModal();
  }, []);

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (busy || blocked || unchanged) {
      return;
    }

    if (isDelete) {
      const parsed = brandDeleteInputSchema.safeParse({
        reason: value,
      });

      if (!parsed.success) {
        setValidationError(
          parsed.error.issues[0]?.message ??
            "دلیل حذف معتبر نیست.",
        );

        return;
      }

      setValidationError(null);

      void onSubmit(parsed.data.reason);

      return;
    }

    const parsed = brandNameInputSchema.safeParse({
      name: value,
    });

    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ??
          "نام برند معتبر نیست.",
      );

      return;
    }

    setValidationError(null);

    void onSubmit(parsed.data.name);
  }

  function handleValueChange(nextValue: string) {
    setValue(nextValue);
    setValidationError(null);
    onValueChange();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="brand-dialog-title"
      aria-describedby="brand-dialog-description"
      onClose={onClose}
      onCancel={(event) => {
        if (busy) {
          event.preventDefault();
        }
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !busy
        ) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,480px)] max-w-none overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col"
      >
        <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <h2
            id="brand-dialog-title"
            className="text-lg font-bold text-ink"
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="بستن پنجره"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-5 px-5 py-6 sm:px-6">
          <p
            id="brand-dialog-description"
            className="text-sm leading-7 text-muted"
          >
            {mode.kind === "create"
              ? "نام برند جدید را وارد کنید."
              : mode.kind === "edit"
                ? `نام برند «${mode.brand.name}» را ویرایش کنید.`
                : `آیا از حذف برند «${mode.brand.name}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`}
          </p>

          <div className="space-y-2">
            <label
              htmlFor="brand-dialog-value"
              className="block text-sm font-semibold text-ink"
            >
              {isDelete ? "دلیل حذف برند" : "نام برند"}

              <span
                aria-hidden="true"
                className="mr-1 text-brand"
              >
                *
              </span>
            </label>

            {isDelete ? (
              <textarea
                id="brand-dialog-value"
                autoFocus
                required
                rows={4}
                maxLength={1000}
                value={value}
                disabled={busy || blocked}
                aria-invalid={Boolean(validationError)}
                aria-describedby={
                  validationError
                    ? "brand-dialog-validation-error"
                    : undefined
                }
                onChange={(event) =>
                  handleValueChange(event.target.value)
                }
                placeholder="دلیل حذف این برند را بنویسید..."
                className="w-full resize-y rounded-xl border border-border bg-surface px-4 py-3 text-sm leading-7 text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:opacity-60"
              />
            ) : (
              <input
                id="brand-dialog-value"
                autoFocus
                required
                type="text"
                maxLength={100}
                value={value}
                disabled={busy || blocked}
                aria-invalid={Boolean(validationError)}
                aria-describedby={
                  validationError
                    ? "brand-dialog-validation-error"
                    : undefined
                }
                onChange={(event) =>
                  handleValueChange(event.target.value)
                }
                placeholder="نام برند را وارد کنید"
                className="h-12 w-full rounded-xl border border-border bg-surface px-4 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:opacity-60"
              />
            )}

            <p className="text-xs text-muted">
              {isDelete
                ? "دلیل حذف در تاریخچه فعالیت‌ها ثبت می‌شود."
                : "نام برند باید بین ۱ تا ۱۰۰ کاراکتر باشد."}
            </p>

            {validationError && (
              <p
                id="brand-dialog-validation-error"
                role="alert"
                className="text-sm text-red-700"
              >
                {validationError}
              </p>
            )}

            {unchanged && (
              <p className="text-sm text-muted">
                هنوز تغییری در نام برند ایجاد نشده است.
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
            >
              {error}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap justify-end gap-3 border-t border-border px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-11 rounded-xl border border-border px-5 text-sm font-medium text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
          >
            {blocked
              ? "بستن و بررسی فهرست"
              : "انصراف"}
          </button>

          <button
            type="submit"
            disabled={busy || blocked || unchanged}
            className={[
              "min-h-11 rounded-xl px-5 text-sm font-semibold",
              "text-white transition-colors",
              "focus-visible:outline-2",
              "focus-visible:outline-offset-2",
              "disabled:cursor-not-allowed disabled:opacity-50",
              isDelete
                ? "bg-red-700 hover:bg-red-800 focus-visible:outline-red-700"
                : "bg-brand hover:bg-brand/90 focus-visible:outline-brand",
            ].join(" ")}
          >
            {busy
              ? "در حال پردازش..."
              : mode.kind === "create"
                ? "ایجاد برند"
                : mode.kind === "edit"
                  ? "ذخیره تغییرات"
                  : "تأیید حذف"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}