import type { EditorialKind } from "../schemas/editorial";

import { ui } from "../shared/ui-copy";

export type EditorialDraft = {
  name: string;
  slug: string;
  bio: string;
  avatar: string;
  position: string;
  active: boolean;
};

type Props = {
  kind: EditorialKind;
  draft: EditorialDraft;
  disabled: boolean;
  onChange(patch: Partial<EditorialDraft>): void;
};

const inputClass =
  "mt-1.5 block min-h-11 w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand";

export function EditorialFields({ kind, draft, disabled, onChange }: Props) {
  const isAuthor = kind === "authors";

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium text-ink">
        {isAuthor ? ui.authorName : ui.categoryName}

        <input
          className={inputClass}
          required
          maxLength={120}
          disabled={disabled}
          value={draft.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </label>

      {isAuthor ? (
        <>
          <label className="text-sm font-medium text-ink sm:col-span-2">
            {ui.authorBio}

            <textarea
              className={inputClass}
              rows={3}
              maxLength={2000}
              disabled={disabled}
              value={draft.bio}
              onChange={(event) => onChange({ bio: event.target.value })}
            />
          </label>
        </>
      ) : (
        <>
          <label className="text-sm font-medium text-ink">
            {ui.categorySlug}

            <input
              className={inputClass}
              dir="ltr"
              required
              maxLength={160}
              disabled={disabled}
              placeholder="skin-care"
              value={draft.slug}
              onChange={(event) => onChange({ slug: event.target.value })}
            />

            <span className="mt-1 block text-xs text-muted">{ui.slugHint}</span>
          </label>

          <label className="text-sm font-medium text-ink">
            {ui.position}

            <input
              className={inputClass}
              type="number"
              min={0}
              max={1000000}
              required
              disabled={disabled}
              value={draft.position}
              onChange={(event) => onChange({ position: event.target.value })}
            />
          </label>
        </>
      )}

      <label className="flex items-center gap-3 text-sm font-medium text-ink">
        <input
          className="size-5 accent-brand"
          type="checkbox"
          checked={draft.active}
          disabled={disabled}
          onChange={(event) => onChange({ active: event.target.checked })}
        />

        {ui.enabled}
      </label>
    </div>
  );
}
