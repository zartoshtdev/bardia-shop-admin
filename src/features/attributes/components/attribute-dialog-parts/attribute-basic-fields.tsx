"use client";

import type {
  AttributeDefinition,
  AttributeKind,
} from "../../schemas/attribute-schema";

import type {
  AttributeFormDraft,
} from "../../shared/lib/attribute-form";

import type {
  DraftChangeHandler,
  FieldErrorReader,
} from "./attribute-dialog-types";

import {
  INPUT_CLASS,
  ATTRIBUTE_KINDS,
} from "./attribute-dialog-config";

type Props = {
  draft: AttributeFormDraft;
  original: AttributeDefinition | null;
  sourceCategoryName: string;
  busy: boolean;
  blocked: boolean;
  fieldError: FieldErrorReader;
  changeDraft: DraftChangeHandler;
};

export function AttributeBasicFields({
  draft,
  original,
  sourceCategoryName,
  busy,
  blocked,
  fieldError,
  changeDraft,
}: Props) {
  return (
    <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="attribute-key"
                className="block text-sm font-semibold text-ink"
              >
                کلید فنی
              </label>

              <input
                id="attribute-key"
                dir="ltr"
                spellCheck={false}
                autoComplete="off"
                type="text"
                maxLength={50}
                value={draft.key}
                readOnly={original !== null}
                disabled={busy || blocked}
                aria-invalid={Boolean(
                  fieldError("key"),
                )}
                onChange={(event) =>
                  changeDraft(
                    "key",
                    event.target.value,
                  )
                }
                placeholder="skin_type"
                className={`${INPUT_CLASS} text-left font-mono`}
              />

              <p className="text-xs leading-6 text-muted">
                فقط حروف کوچک انگلیسی، عدد و
                زیرخط؛ شروع با حرف انگلیسی.
              </p>

              {original && (
                <p className="text-xs text-muted">
                  کلید فنی پس از ایجاد قابل تغییر نیست.
                </p>
              )}

              {fieldError("key") && (
                <p
                  role="alert"
                  className="text-sm text-red-700"
                >
                  {fieldError("key")}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="attribute-source"
                className="block text-sm font-semibold text-ink"
              >
                دسته مبدأ
              </label>

              <input
                id="attribute-source"
                type="text"
                readOnly
                value={sourceCategoryName}
                className={`${INPUT_CLASS} cursor-default bg-canvas`}
              />

              <p className="text-xs leading-6 text-muted">
                دسته مبدأ پس از ایجاد قابل انتقال نیست.
              </p>

              {fieldError("category_id") && (
                <p
                  role="alert"
                  className="text-sm text-red-700"
                >
                  {fieldError("category_id")}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="attribute-label"
              className="block text-sm font-semibold text-ink"
            >
              عنوان نمایشی
            </label>

            <input
              id="attribute-label"
              autoFocus
              type="text"
              maxLength={100}
              value={draft.label}
              disabled={busy || blocked}
              aria-invalid={Boolean(
                fieldError("label"),
              )}
              onChange={(event) =>
                changeDraft(
                  "label",
                  event.target.value,
                )
              }
              placeholder="مثلاً نوع پوست"
              className={INPUT_CLASS}
            />

            {fieldError("label") && (
              <p
                role="alert"
                className="text-sm text-red-700"
              >
                {fieldError("label")}
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="attribute-kind"
                className="block text-sm font-semibold text-ink"
              >
                نوع مقدار
              </label>

              <select
                id="attribute-kind"
                value={draft.kind}
                disabled={busy || blocked}
                aria-invalid={Boolean(
                  fieldError("kind"),
                )}
                onChange={(event) =>
                  changeDraft(
                    "kind",
                    event.target.value as AttributeKind,
                  )
                }
                className={INPUT_CLASS}
              >
                {ATTRIBUTE_KINDS.map((kind) => (
                  <option
                    key={kind.value}
                    value={kind.value}
                  >
                    {kind.label}
                  </option>
                ))}
              </select>

              {fieldError("kind") && (
                <p
                  role="alert"
                  className="text-sm text-red-700"
                >
                  {fieldError("kind")}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="attribute-position"
                className="block text-sm font-semibold text-ink"
              >
                ترتیب نمایش
              </label>

              <input
                id="attribute-position"
                type="text"
                inputMode="numeric"
                value={draft.position}
                disabled={busy || blocked}
                aria-invalid={Boolean(
                  fieldError("position"),
                )}
                onChange={(event) =>
                  changeDraft(
                    "position",
                    event.target.value,
                  )
                }
                placeholder="۰"
                className={INPUT_CLASS}
              />

              <p className="text-xs text-muted">
                عدد صحیح بین ۰ تا ۱۰۰۰۰
              </p>

              {fieldError("position") && (
                <p
                  role="alert"
                  className="text-sm text-red-700"
                >
                  {fieldError("position")}
                </p>
              )}
            </div>
          </div>
    </>
  );
}
