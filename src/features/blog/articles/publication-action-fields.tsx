"use client";

import { useEffect, useRef, useState } from "react";

import type { ArticleDetail } from "./schema";
import type { PublicationValidation } from "./publication-schema";
import type { Action } from "./publication-messages";

type Props = {
  article: ArticleDetail | null;
  validation: PublicationValidation | null;
  disabled: boolean;
  canPublish: boolean;
  scheduleLocal: string;
  setScheduleLocal(value: string): void;
  reason: string;
  setReason(value: string): void;
  zone: string;
  run(action: Action): void;
};

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

const months = [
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

const pad = (value: number) => String(value).padStart(2, "0");

const calendar = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

function persianParts(date: Date) {
  const items = calendar.formatToParts(date);

  const number = (type: string) => Number(items.find((item) => item.type === type)?.value ?? 0);

  return {
    year: number("year"),
    month: number("month"),
    day: number("day"),
  };
}

function fromPersian(year: number, month: number, day: number): Date | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const start = new Date(year + 620, 11, 1);
  const end = new Date(year + 622, 5, 1);

  for (const cursor = new Date(start); cursor < end; cursor.setDate(cursor.getDate() + 1)) {
    const parts = persianParts(cursor);

    if (parts.year === year && parts.month === month && parts.day === day) {
      return new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    }
  }

  return null;
}

function initialDate(): DateParts {
  const date = new Date();

  date.setHours(date.getHours() + 1);

  return {
    ...persianParts(date),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

function partsFromISO(value: string): DateParts | null {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return {
    ...persianParts(date),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

function formatForExistingLogic(parts: DateParts): string {
  const date = fromPersian(parts.year, parts.month, parts.day);

  if (!date) return "";

  const localDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    parts.hour,
    parts.minute,
  );

  // Reject local times that are normalized by DST transitions.
  if (
    localDate.getFullYear() !== date.getFullYear() ||
    localDate.getMonth() !== date.getMonth() ||
    localDate.getDate() !== date.getDate() ||
    localDate.getHours() !== parts.hour ||
    localDate.getMinutes() !== parts.minute
  ) {
    return "";
  }

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-` +
    `${pad(date.getDate())}T${pad(parts.hour)}:${pad(parts.minute)}`
  );
}

const actionClass =
  "min-h-16 rounded-2xl border-2 border-rose-100 bg-white px-4 py-4 text-sm font-bold text-slate-800 shadow-sm transition-all hover:border-rose-300 hover:bg-rose-50 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40";

type DropOption = {
  value: number;
  label: string;
  disabled?: boolean;
};

function FancySelect({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  options: DropOption[];
  disabled: boolean;
  onChange(value: number): void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;

    function closeOnOutside(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        root.current?.querySelector<HTMLButtonElement>('[aria-haspopup="listbox"]')?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  function choose(value: number) {
    onChange(value);
    setOpen(false);

    root.current?.querySelector<HTMLButtonElement>('[aria-haspopup="listbox"]')?.focus();
  }

  return (
    <div ref={root} className="relative min-w-0">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        className={[
          "flex min-h-14 w-full items-center justify-between",
          "gap-3 rounded-2xl border-2 border-rose-100",
          "bg-white px-5 py-3 text-right text-sm font-bold",
          "text-slate-800 shadow-sm transition-all",
          "hover:border-rose-300 hover:bg-rose-50/40",
          "focus:outline-none focus:ring-4 focus:ring-rose-100",
          "disabled:cursor-not-allowed disabled:opacity-40",
          open ? "border-rose-400 ring-4 ring-rose-100" : "",
        ].join(" ")}
      >
        <span>{selected?.label ?? "انتخاب کنید"}</span>

        <span
          aria-hidden="true"
          className={["text-lg text-rose-500 transition-transform", open ? "rotate-180" : ""].join(
            " ",
          )}
        >
          ⌄
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={[
            "absolute left-0 right-0 top-full z-50 mt-2",
            "max-h-64 overflow-y-auto overscroll-contain",
            "rounded-2xl border border-rose-200",
            "bg-white p-2 shadow-2xl shadow-rose-200/50",
          ].join(" ")}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              disabled={option.disabled}
              onClick={() => choose(option.value)}
              className={[
                "mb-1 flex min-h-10 w-full items-center",
                "justify-between rounded-xl px-4 py-2",
                "text-right text-sm transition-colors",
                "disabled:cursor-not-allowed disabled:opacity-30",
                option.value === value
                  ? "bg-rose-50 font-extrabold text-rose-700"
                  : "font-medium text-slate-700 hover:bg-rose-50",
              ].join(" ")}
            >
              <span>{option.label}</span>

              {option.value === value && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function PublicationActionFields({
  article,
  validation,
  disabled,
  canPublish,
  scheduleLocal,
  setScheduleLocal,
  reason: _reason,
  setReason: _setReason,
  zone,
  run,
}: Props) {
  const [selection, setSelection] = useState<DateParts>(initialDate);

  const [edited, setEdited] = useState(false);

  const [loadedSchedule, setLoadedSchedule] = useState<string | null>(null);

  // Display an existing server schedule without changing
  // the request payload or overwriting a user's edits.
  useEffect(() => {
    const serverTime = article?.scheduled_at;

    if (!serverTime || edited || loadedSchedule === serverTime) {
      return;
    }

    const parts = partsFromISO(serverTime);

    if (parts) {
      setSelection(parts);
      setLoadedSchedule(serverTime);
    }
  }, [article?.scheduled_at, edited, loadedSchedule]);

  function update(next: DateParts) {
    setEdited(true);
    setSelection(next);

    // Only an explicit user interaction changes scheduleLocal.
    // The existing action hook still performs ISO conversion.
    setScheduleLocal(formatForExistingLogic(next));
  }

  const selectedDay = fromPersian(selection.year, selection.month, selection.day);

  const selectedLabel = selectedDay
    ? selectedDay.toLocaleDateString("fa-IR-u-ca-persian", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "تاریخ نامعتبر";

  const yearOptions = Array.from({ length: 11 }, (_, index) => initialDate().year + index);

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          className={`${actionClass} border-rose-300 text-rose-700`}
          disabled={disabled || !canPublish}
          onClick={() => run("publish")}
        >
          انتشار نسخه کاری ذخیره‌شده
        </button>

        <button
          type="button"
          className={actionClass}
          disabled={disabled || !article?.scheduled_revision_id}
          onClick={() => run("cancel")}
        >
          لغو زمان‌بندی
        </button>

        <button
          type="button"
          className={actionClass}
          disabled={disabled || article?.status !== "published"}
          onClick={() => run("unpublish")}
        >
          لغو انتشار
        </button>

        <button
          type="button"
          className={actionClass}
          disabled={disabled || article?.status === "archived"}
          onClick={() => run("archive")}
        >
          بایگانی
        </button>
      </div>

      <section className="overflow-visible rounded-[26px] border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-pink-50 p-5 shadow-inner sm:p-7">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">زمان‌بندی انتشار</h2>

            <p className="mt-2 text-sm leading-7 text-slate-500">
              تاریخ شمسی و ساعت انتشار را مشخص کنید.
            </p>
          </div>

          <span className="rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700">
            تقویم شمسی
          </span>
        </header>

        <div className="grid gap-6 sm:grid-cols-3">
          <label className="space-y-2">
            <span className="block text-xs font-bold text-slate-600">سال</span>

            <FancySelect
              label="سال شمسی"
              value={selection.year}
              disabled={disabled}
              options={yearOptions.map((year) => ({
                value: year,
                label: year.toLocaleString("fa-IR", {
                  useGrouping: false,
                }),
              }))}
              onChange={(year) => update({ ...selection, year })}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs font-bold text-slate-600">ماه</span>

            <FancySelect
              label="ماه شمسی"
              value={selection.month}
              disabled={disabled}
              options={months.map((month, index) => ({
                value: index + 1,
                label: month,
              }))}
              onChange={(month) => update({ ...selection, month })}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs font-bold text-slate-600">روز</span>

            <FancySelect
              label="روز شمسی"
              value={selection.day}
              disabled={disabled}
              options={Array.from({ length: 31 }, (_, index) => {
                const day = index + 1;

                return {
                  value: day,
                  label: day.toLocaleString("fa-IR", {
                    useGrouping: false,
                  }),
                  disabled: !fromPersian(selection.year, selection.month, day),
                };
              })}
              onChange={(day) => update({ ...selection, day })}
            />
          </label>
        </div>

        <div className="mt-7 grid gap-6 sm:grid-cols-2">
          <label className="space-y-2">
            <span className="block text-xs font-bold text-slate-600">ساعت</span>

            <FancySelect
              label="ساعت انتشار"
              value={selection.hour}
              disabled={disabled}
              options={Array.from({ length: 24 }, (_, hour) => ({
                value: hour,
                label: pad(hour),
              }))}
              onChange={(hour) => update({ ...selection, hour })}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs font-bold text-slate-600">دقیقه</span>

            <FancySelect
              label="دقیقه انتشار"
              value={selection.minute}
              disabled={disabled}
              options={Array.from({ length: 60 }, (_, minute) => ({
                value: minute,
                label: pad(minute),
              }))}
              onChange={(minute) => update({ ...selection, minute })}
            />
          </label>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-rose-100 bg-white/80 p-5">
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-500">زمان انتخاب‌شده</p>

            <p className="text-lg font-extrabold text-rose-800">{selectedLabel}</p>

            <p className="text-sm font-bold text-slate-700">
              ساعت {pad(selection.hour)}:{pad(selection.minute)}
            </p>

            <p className="text-xs text-slate-500">منطقه زمانی دستگاه: {zone}</p>
          </div>

          <button
            type="button"
            className="min-h-12 rounded-xl bg-rose-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-rose-200 transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={
              disabled || !validation?.valid || !scheduleLocal || article?.status === "archived"
            }
            onClick={() => run("schedule")}
          >
            {article?.scheduled_revision_id ? "زمان‌بندی مجدد" : "ثبت زمان‌بندی"}
          </button>
        </div>

        {edited && !selectedDay && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            تاریخ انتخاب‌شده معتبر نیست.
          </p>
        )}
      </section>
    </div>
  );
}
