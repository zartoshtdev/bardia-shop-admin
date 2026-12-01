"use client";
import { useEffect, useRef, useState } from "react";
import { discountClockParts, updateDiscountClock } from "../shared/lib/discount-clock";
import { PersianAdminDatePicker } from "@/features/inventory/components/inventory-parts/persian-admin-date-picker";

import type { ProductVariantFormRow } from "../shared/lib/product-form-mapper";

type DiscountFields = Pick<
  ProductVariantFormRow,
  "discount_price_toman" | "discount_start" | "discount_end"
>;

type Props = {
  value: DiscountFields;
  idPrefix: string;
  disabled?: boolean;
  onChange: (changes: Partial<DiscountFields>) => void;
};

const inputClass =
  "h-12 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand disabled:opacity-50";

const persianClockNumbers = new Intl.NumberFormat("fa-IR", { useGrouping: false });

const clockHours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, "0"));

const clockMinutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"));

const clockSelectClass = [
  "min-h-11 w-full min-w-0 cursor-pointer",
  "rounded-xl border border-border",
  "bg-surface px-3 text-center text-sm",
  "font-semibold text-ink outline-none",
  "transition hover:border-brand",
  "focus:border-brand focus:ring-2",
  "focus:ring-brand/20",
  "disabled:cursor-not-allowed",
  "disabled:opacity-50",
].join(" ");
type PersianClockDropdownProps = {
  value: string;
  kind: "hour" | "minute";
  ariaLabel: string;
  disabled: boolean;
  onChange: (value: string) => void;
};

function PersianClockDropdown({
  value,
  kind,
  ariaLabel,
  disabled,
  onChange,
}: PersianClockDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const options = kind === "hour" ? clockHours : clockMinutes;

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target;

      if (target instanceof Node && !rootRef.current?.contains(target)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (disabled) {
      setOpen(false);
    }
  }, [disabled]);

  function selectOption(next: string) {
    onChange(next);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div ref={rootRef} dir="rtl" className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={[
          "flex min-h-12 w-full min-w-0",
          "items-center justify-between gap-2",
          "rounded-xl border px-3",
          "bg-surface text-ink shadow-sm",
          "transition-colors duration-150",
          "hover:border-brand",
          "focus-visible:outline-none",
          "focus-visible:ring-2",
          "focus-visible:ring-brand/30",
          "disabled:cursor-not-allowed",
          "disabled:opacity-50",
          open ? "border-brand ring-2 ring-brand/10" : "border-border",
        ].join(" ")}
      >
        <span className="text-base font-bold tabular-nums">
          {persianClockNumbers.format(Number(value)).padStart(2, "۰")}
        </span>

        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={[
            "size-4 shrink-0 text-muted",
            "transition-transform duration-150",
            open ? "rotate-180" : "",
          ].join(" ")}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={[
            "absolute left-0 right-0 top-full",
            "z-[100] mt-2 max-h-52",
            "overflow-y-auto overscroll-contain",
            "rounded-2xl border border-border",
            "bg-surface p-1.5 shadow-2xl",
            "ring-1 ring-black/5",
          ].join(" ")}
          onKeyDown={(event) => {
            const buttons = Array.from(
              event.currentTarget.querySelectorAll('button[role="option"]'),
            );

            const activeIndex = buttons.findIndex((button) => button === document.activeElement);

            let nextIndex: number | null = null;

            if (event.key === "ArrowDown") {
              nextIndex = Math.min(activeIndex + 1, buttons.length - 1);
            } else if (event.key === "ArrowUp") {
              nextIndex = Math.max(activeIndex < 0 ? 0 : activeIndex - 1, 0);
            } else if (event.key === "Home") {
              nextIndex = 0;
            } else if (event.key === "End") {
              nextIndex = buttons.length - 1;
            }

            if (nextIndex !== null) {
              event.preventDefault();

              (buttons[nextIndex] as HTMLButtonElement)?.focus();
            }
          }}
        >
          {options.map((option) => {
            const selected = option === value;

            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => selectOption(option)}
                className={[
                  "flex min-h-10 w-full",
                  "items-center justify-between",
                  "rounded-xl px-3 text-sm",
                  "font-semibold tabular-nums",
                  "transition-colors",
                  "focus-visible:outline-none",
                  "focus-visible:ring-2",
                  "focus-visible:ring-brand/30",
                  selected ? "bg-brand/10 text-brand" : "text-ink hover:bg-canvas",
                ].join(" ")}
              >
                <span>{persianClockNumbers.format(Number(option)).padStart(2, "۰")}</span>

                {selected && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4 text-brand"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
export function ProductDiscountFields({ value, idPrefix, disabled = false, onChange }: Props) {
  const hasDiscount = Boolean(
    value.discount_price_toman || value.discount_start || value.discount_end,
  );

  return (
    <section className="mt-5 space-y-4 border-t border-border pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-ink">تخفیف زمان‌بندی‌شده</h4>

          <p className="mt-1 text-xs leading-6 text-muted">
            قیمت به تومان و زمان‌ها به وقت تهران هستند.
          </p>
        </div>

        {hasDiscount && (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({
                discount_price_toman: "",
                discount_start: "",
                discount_end: "",
              })
            }
            className="min-h-10 rounded-xl border border-border px-3 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            حذف کامل تخفیف
          </button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <label htmlFor={`${idPrefix}-discount`} className="block text-sm font-medium text-ink">
            قیمت تخفیف (تومان)
          </label>

          <input
            id={`${idPrefix}-discount`}
            type="text"
            inputMode="numeric"
            dir="ltr"
            maxLength={24}
            placeholder="۲۲۰۰۰۰"
            disabled={disabled}
            value={value.discount_price_toman}
            onChange={(event) =>
              onChange({
                discount_price_toman: event.target.value,
              })
            }
            className={`${inputClass} text-left`}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor={`${idPrefix}-start`} className="block text-sm font-medium text-ink">
            شروع تخفیف (تهران)
          </label>

          <div className="space-y-2">
            <PersianAdminDatePicker
              id={`${idPrefix}-start`}
              label="تاریخ شروع تخفیف"
              disabled={disabled}
              value={value.discount_start.slice(0, 10)}
              onChange={(day) =>
                onChange({
                  discount_start: `${day}T${value.discount_start.slice(11, 16) || "00:00"}`,
                })
              }
            />

            <div
              dir="rtl"
              className="
    rounded-2xl border border-border
    bg-canvas/60 p-3
  "
            >
              <p className="mb-3 text-xs font-medium text-muted">ساعت شروع به وقت تهران</p>

              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <label className="order-3 min-w-0 space-y-1">
                  <span className="block text-xs text-muted">ساعت</span>

                  <PersianClockDropdown
                    kind="hour"
                    ariaLabel="ساعت شروع تخفیف"
                    disabled={disabled || !value.discount_start}
                    value={discountClockParts(value.discount_start).hour}
                    onChange={(next) =>
                      onChange({
                        discount_start: updateDiscountClock(value.discount_start, "hour", next),
                      })
                    }
                  />
                </label>

                <span aria-hidden="true" className="order-2 pb-3 text-lg font-bold text-brand">
                  :
                </span>

                <label className="order-1 min-w-0 space-y-1">
                  <span className="block text-xs text-muted">دقیقه</span>

                  <PersianClockDropdown
                    kind="minute"
                    ariaLabel="دقیقه شروع تخفیف"
                    disabled={disabled || !value.discount_start}
                    value={discountClockParts(value.discount_start).minute}
                    onChange={(next) =>
                      onChange({
                        discount_start: updateDiscountClock(value.discount_start, "minute", next),
                      })
                    }
                  />
                </label>
              </div>

              <p className="mt-3 text-xs text-muted">ساعت رسمی ایران، قالب ۲۴ ساعته</p>
            </div>

            {value.discount_start && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange({ discount_start: "" })}
                className="text-xs text-red-700 disabled:opacity-50"
              >
                پاک‌کردن تاریخ شروع
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor={`${idPrefix}-end`} className="block text-sm font-medium text-ink">
            پایان تخفیف (تهران)
          </label>

          <div className="space-y-2">
            <PersianAdminDatePicker
              id={`${idPrefix}-end`}
              label="تاریخ پایان تخفیف"
              disabled={disabled}
              value={value.discount_end.slice(0, 10)}
              onChange={(day) =>
                onChange({
                  discount_end: `${day}T${value.discount_end.slice(11, 16) || "23:59"}`,
                })
              }
            />

            <div
              dir="rtl"
              className="
    rounded-2xl border border-border
    bg-canvas/60 p-3
  "
            >
              <p className="mb-3 text-xs font-medium text-muted">ساعت پایان به وقت تهران</p>

              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <label className="order-3 min-w-0 space-y-1">
                  <span className="block text-xs text-muted">ساعت</span>

                  <PersianClockDropdown
                    kind="hour"
                    ariaLabel="ساعت پایان تخفیف"
                    disabled={disabled || !value.discount_end}
                    value={discountClockParts(value.discount_end).hour}
                    onChange={(next) =>
                      onChange({
                        discount_end: updateDiscountClock(value.discount_end, "hour", next),
                      })
                    }
                  />
                </label>

                <span aria-hidden="true" className="order-2 pb-3 text-lg font-bold text-brand">
                  :
                </span>

                <label className="order-1 min-w-0 space-y-1">
                  <span className="block text-xs text-muted">دقیقه</span>

                  <PersianClockDropdown
                    kind="minute"
                    ariaLabel="دقیقه پایان تخفیف"
                    disabled={disabled || !value.discount_end}
                    value={discountClockParts(value.discount_end).minute}
                    onChange={(next) =>
                      onChange({
                        discount_end: updateDiscountClock(value.discount_end, "minute", next),
                      })
                    }
                  />
                </label>
              </div>

              <p className="mt-3 text-xs text-muted">ساعت رسمی ایران، قالب ۲۴ ساعته</p>
            </div>

            {value.discount_end && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange({ discount_end: "" })}
                className="text-xs text-red-700 disabled:opacity-50"
              >
                پاک‌کردن تاریخ پایان
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs leading-6 text-muted">
        برای ثبت تخفیف، قیمت و هر دو تاریخ لازم‌اند. قیمت تخفیف باید کمتر از قیمت پایه باشد و زمان
        پایان بعد از زمان شروع قرار بگیرد.
      </p>
    </section>
  );
}
