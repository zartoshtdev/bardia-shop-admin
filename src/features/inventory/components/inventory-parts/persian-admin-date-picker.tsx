"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

import {
  epochDayToGregorian,
  epochDayToPersian,
  gregorianToEpochDay,
  gregorianToPersian,
  persianToGregorian,
  type PersianDateParts,
} from "../../lib/persian-date-only";

const MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const numberFormatter = new Intl.NumberFormat("fa-IR", { useGrouping: false });

const DAY_MS = 86400000;

function digits(value: number): string {
  return numberFormatter.format(value);
}

function tehranToday(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: string): string => parts.find((item) => item.type === type)?.value ?? "";

  return [part("year"), part("month"), part("day")].join("-");
}

function moveMonth(date: PersianDateParts, direction: number): PersianDateParts {
  const index = date.year * 12 + date.month - 1 + direction;

  return {
    year: Math.floor(index / 12),
    month: (((index % 12) + 12) % 12) + 1,
    day: 1,
  };
}

type Props = {
  value: string;
  onChange(value: string): void;
  disabled?: boolean;
  id?: string;
  label?: string;
};

export function PersianAdminDatePicker({
  value,
  onChange,
  disabled = false,
  id,
  label = "انتخاب تاریخ",
}: Props) {
  // Value is ALWAYS Gregorian YYYY-MM-DD.
  const selected = gregorianToPersian(value);

  const [open, setOpen] = useState(false);

  const [visible, setVisible] = useState<PersianDateParts>(
    () =>
      selected ??
      gregorianToPersian(tehranToday()) ?? {
        year: 1405,
        month: 1,
        day: 1,
      },
  );

  const closeButton = useRef<HTMLButtonElement>(null);
  const triggerButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    closeButton.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function openCalendar() {
    if (disabled) return;

    setVisible(selected ?? gregorianToPersian(tehranToday()) ?? visible);

    setOpen(true);
  }

  function selectDate(gregorianDate: string) {
    onChange(gregorianDate);
    setOpen(false);
  }

  const firstDay = persianToGregorian({
    ...visible,
    day: 1,
  });

  const firstEpoch = firstDay === null ? null : gregorianToEpochDay(firstDay);

  const weekdayOffset =
    firstEpoch === null ? 0 : (new Date(firstEpoch * DAY_MS).getUTCDay() + 1) % 7;

  const cells = Array.from({ length: 42 }, (_, index) => {
    if (firstEpoch === null) return null;

    const epoch = firstEpoch + index - weekdayOffset;

    const parts = epochDayToPersian(epoch);

    return {
      date: epochDayToGregorian(epoch),
      parts,
      inside: parts.year === visible.year && parts.month === visible.month,
    };
  });

  const today = tehranToday();

  const selectedLabel = selected
    ? [digits(selected.day), MONTHS[selected.month - 1], digits(selected.year)].join(" ")
    : label;

  return (
    <>
      <button
        ref={triggerButton}
        id={id}
        type="button"
        disabled={disabled}
        onClick={openCalendar}
        aria-label={`انتخاب ${label} به شمسی`}
        className="
          flex min-h-12 w-full items-center
          justify-between gap-3
          rounded-xl border border-border
          bg-surface px-4 text-right text-sm
          text-ink outline-none transition
          hover:border-brand
          focus-visible:border-brand
          focus-visible:ring-2
          focus-visible:ring-brand/20
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >
        <span className={selected ? "font-semibold" : "text-muted"}>{selectedLabel}</span>

        <CalendarDays aria-hidden="true" className="size-5 shrink-0 text-muted" />
      </button>

      {open &&
        createPortal(
          <dialog
            ref={(node) => {
              if (node && !node.open) {
                node.showModal();
              }
            }}
            onCancel={() => setOpen(false)}
            aria-label={`تقویم شمسی ${label}`}
            className="
            fixed inset-0 z-[9999] m-auto
            max-h-[calc(100dvh-1rem)]
            w-[calc(100vw-1.5rem)] max-w-sm
            overflow-y-auto overscroll-contain
            rounded-3xl border-0 bg-transparent
            p-0 shadow-none
            backdrop:bg-black/40
          "
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setOpen(false);
              }
            }}
          >
            <section
              dir="rtl"
              className="
              my-auto w-full max-w-sm shrink-0
              rounded-3xl border border-border
              bg-surface p-4 shadow-2xl sm:p-6
            "
            >
              <div
                className="
              mb-5 flex items-center
              justify-between gap-2
            "
              >
                <div>
                  <p className="text-base font-bold text-ink">{label}</p>

                  <p className="mt-1 text-xs text-muted">انتخاب از تقویم هجری خورشیدی</p>
                </div>

                <button
                  ref={closeButton}
                  type="button"
                  aria-label="بستن تقویم"
                  onClick={() => {
                    setOpen(false);
                    triggerButton.current?.focus();
                  }}
                  className="
                  rounded-xl p-2 text-muted
                  transition hover:bg-canvas
                  focus-visible:outline-2
                  focus-visible:outline-brand
                "
                >
                  <X className="size-5" />
                </button>
              </div>

              <div
                className="
              mb-4 flex items-center
              justify-between rounded-2xl
              bg-canvas px-2 py-2
            "
              >
                <button
                  type="button"
                  aria-label="ماه قبل"
                  onClick={() => setVisible((previous) => moveMonth(previous, -1))}
                  className="
                  rounded-lg p-2 hover:bg-surface
                  focus-visible:outline-2
                  focus-visible:outline-brand
                "
                >
                  <ChevronRight className="size-5" />
                </button>

                <div className="flex min-w-0 items-center justify-center gap-2">
                  <label className="min-w-0">
                    <span className="sr-only">انتخاب ماه شمسی</span>
                    <select
                      aria-label="انتخاب ماه شمسی"
                      value={visible.month}
                      onChange={(event) => {
                        const month = Number(event.target.value);

                        setVisible((previous) => ({
                          ...previous,
                          month,
                          day: 1,
                        }));
                      }}
                      className="
                      min-h-11 max-w-full cursor-pointer
                      rounded-xl border border-border
                      bg-surface px-2 text-center
                      text-sm font-bold text-ink
                      outline-none transition
                      hover:border-brand
                      focus-visible:border-brand
                      focus-visible:ring-2
                      focus-visible:ring-brand/20
                    "
                    >
                      {MONTHS.map((month, index) => (
                        <option key={month} value={index + 1}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="min-w-0">
                    <span className="sr-only">انتخاب سال شمسی</span>
                    <select
                      aria-label="انتخاب سال شمسی"
                      value={visible.year}
                      onChange={(event) => {
                        const year = Number(event.target.value);

                        setVisible((previous) => ({
                          ...previous,
                          year,
                          day: 1,
                        }));
                      }}
                      className="
                      min-h-11 max-w-full cursor-pointer
                      rounded-xl border border-border
                      bg-surface px-2 text-center
                      text-sm font-bold text-ink
                      outline-none transition
                      hover:border-brand
                      focus-visible:border-brand
                      focus-visible:ring-2
                      focus-visible:ring-brand/20
                    "
                    >
                      {Array.from({ length: 201 }, (_, index) => 1300 + index).map((year) => (
                        <option key={year} value={year}>
                          {digits(year)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  aria-label="ماه بعد"
                  onClick={() => setVisible((previous) => moveMonth(previous, 1))}
                  className="
                  rounded-lg p-2 hover:bg-surface
                  focus-visible:outline-2
                  focus-visible:outline-brand
                "
                >
                  <ChevronLeft className="size-5" />
                </button>
              </div>

              <div
                className="
              mb-2 grid grid-cols-7
              text-center text-xs
              font-semibold text-muted
            "
              >
                {WEEKDAYS.map((day) => (
                  <span key={day} className="py-2">
                    {day}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {cells.map((cell, index) => (
                  <button
                    key={cell?.date ?? index}
                    type="button"
                    disabled={!cell?.inside}
                    aria-label={
                      cell?.inside
                        ? `${digits(cell.parts.day)} ${
                            MONTHS[cell.parts.month - 1]
                          } ${digits(cell.parts.year)}`
                        : undefined
                    }
                    aria-pressed={Boolean(cell?.inside) && cell?.date === value}
                    onClick={() => {
                      if (!cell?.inside) return;

                      selectDate(cell.date);
                    }}
                    className={[
                      "aspect-square rounded-xl",
                      "text-sm transition",
                      "focus-visible:outline-2",
                      "focus-visible:outline-brand",
                      !cell?.inside
                        ? "invisible"
                        : cell.date === value
                          ? "bg-brand font-bold text-white"
                          : cell.date === today
                            ? "border border-brand font-semibold text-brand hover:bg-canvas"
                            : "text-ink hover:bg-canvas",
                    ].join(" ")}
                  >
                    {cell?.inside ? digits(cell.parts.day) : ""}
                  </button>
                ))}
              </div>

              <div
                className="
              mt-5 flex items-center
              justify-between border-t
              border-border pt-4
            "
              >
                <button
                  type="button"
                  className="
                  rounded-xl px-3 py-2
                  text-sm font-semibold text-brand
                  hover:bg-canvas
                "
                  onClick={() => selectDate(today)}
                >
                  امروز
                </button>

                <span dir="ltr" className="text-xs text-muted">
                  {selected ? selectedLabel : "تاریخی انتخاب نشده"}
                </span>
              </div>
            </section>
          </dialog>,
          document.body,
        )}
    </>
  );
}
