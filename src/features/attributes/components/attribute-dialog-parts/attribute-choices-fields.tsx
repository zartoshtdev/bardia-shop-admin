"use client";

import {
  Plus,
  Trash2,
} from "lucide-react";

import type {
  AttributeFormDraft,
} from "../../shared/lib/attribute-form";

import type {
  FieldErrorReader,
} from "./attribute-dialog-types";

import {
  INPUT_CLASS,
} from "./attribute-dialog-config";

type Props = {
  draft: AttributeFormDraft;
  usesChoices: boolean;
  busy: boolean;
  blocked: boolean;
  fieldError: FieldErrorReader;
  addChoice: () => void;
  changeChoice: (
    index: number,
    value: string,
  ) => void;
  removeChoice: (index: number) => void;
};

export function AttributeChoicesFields({
  draft,
  usesChoices,
  busy,
  blocked,
  fieldError,
  addChoice,
  changeChoice,
  removeChoice,
}: Props) {
  return (
    <>
          {usesChoices && (
            <div className="space-y-4 rounded-xl border border-border bg-canvas p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    گزینه‌های ویژگی
                  </h3>

                  <p className="mt-1 text-xs text-muted">
                    حداقل یک گزینه و حداکثر
                    ۱۰۰ گزینه مجاز است.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addChoice}
                  disabled={
                    busy ||
                    blocked ||
                    draft.choices.length >= 100
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink disabled:opacity-50"
                >
                  <Plus
                    size={15}
                    aria-hidden="true"
                  />
                  افزودن گزینه
                </button>
              </div>

              {draft.choices.map(
                (choice, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <label
                        htmlFor={`attribute-choice-${index}`}
                        className="block text-xs text-muted"
                      >
                        گزینه{" "}
                        {(index + 1).toLocaleString(
                          "fa-IR",
                        )}
                      </label>

                      <input
                        id={`attribute-choice-${index}`}
                        type="text"
                        maxLength={200}
                        value={choice}
                        disabled={busy || blocked}
                        onChange={(event) =>
                          changeChoice(
                            index,
                            event.target.value,
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeChoice(index)
                      }
                      disabled={busy || blocked}
                      aria-label={`حذف گزینه ${index + 1}`}
                      className="mt-5 flex size-10 shrink-0 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2
                        size={17}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                ),
              )}

              {draft.choices.length === 0 && (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs leading-6 text-muted">
                  هنوز گزینه‌ای اضافه نشده است.
                </p>
              )}

              {fieldError("choices") && (
                <p
                  role="alert"
                  className="text-sm text-red-700"
                >
                  {fieldError("choices")}
                </p>
              )}
            </div>
          )}
    </>
  );
}
