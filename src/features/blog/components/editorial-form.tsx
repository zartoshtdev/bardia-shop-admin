"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { uploadProductImage } from "@/features/products/api/media-api";
import { useUnsavedNavigation } from "@/features/admin-shell/hooks/use-unsaved-navigation";
import { saveEditorial } from "../api/editorial-api";
import {
  authorCreateSchema,
  categoryCreateSchema,
  type EditorialKind,
  type EditorialRecord,
} from "../schemas/editorial";
import { editorialError } from "../shared/editorial-errors";
import { ui } from "../shared/ui-copy";
import { GenerationCoverPicker } from "../operations/generation-cover-picker";
import { explainGenerationCoverUploadError } from "../operations/generation-cover-upload";
import { EditorialFields, type EditorialDraft } from "./editorial-fields";

import { clearEditorialDraft, readEditorialDraft, saveEditorialDraft } from "./editorial-workspace";

type Props = {
  kind: EditorialKind;
  record: EditorialRecord | null;
  onClose(): void;
  onSaved(): void;
};

function initialDraft(record: EditorialRecord | null): EditorialDraft {
  return {
    name: record ? ("name" in record ? record.name : record.display_name) : "",
    slug: record && "slug" in record ? record.slug : "",
    bio: record && "bio" in record ? record.bio : "",
    avatar: record && "avatar_media_id" in record ? (record.avatar_media_id ?? "") : "",
    position: record && "position" in record ? String(record.position) : "0",
    active: record?.active ?? true,
  };
}

export function EditorialForm({ kind, record, onClose, onSaved }: Props) {
  const [draft, setDraft] = useState(() => initialDraft(record));
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving">("idle");
  const [message, setMessage] = useState("");
  const lock = useRef(false);

  const [draftReady, setDraftReady] = useState(record !== null);

  const [draftWarning, setDraftWarning] = useState(false);

  useEffect(() => {
    if (record) {
      return;
    }

    let live = true;

    void readEditorialDraft(kind).then((stored) => {
      if (!live) {
        return;
      }

      if (stored) {
        setDraft(stored.draft);
        setAvatarFile(stored.file);
      }

      setDraftReady(true);
    });

    return () => {
      live = false;
    };
  }, [kind, record]);

  useEffect(() => {
    if (record || !draftReady) {
      return;
    }

    void saveEditorialDraft(kind, draft, avatarFile).catch(() => {
      setDraftWarning(true);
    });
  }, [kind, record, draftReady, draft, avatarFile]);

  const busy = phase !== "idle";
  const isAuthor = kind === "authors";

  /**
   * Editing existing server records:
   *
   * - Only compare with the authoritative starting
   *   record received by this form.
   * - Never persist unsaved edit values as a draft.
   * - New author/category forms retain their existing
   *   independent IndexedDB draft persistence.
   */
  const dirty =
    record !== null &&
    (JSON.stringify(draft) !== JSON.stringify(initialDraft(record)) || avatarFile !== null);

  const { requestClose, dialog: unsavedDialog } = useUnsavedNavigation(dirty, onClose);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    setMessage("");

    const raw = isAuthor
      ? {
          display_name: draft.name,
          bio: draft.bio,
          avatar_media_id: draft.avatar.trim() || null,
          active: draft.active,
        }
      : {
          name: draft.name,
          slug: draft.slug,
          position: Number(draft.position),
          active: draft.active,
        };

    const checked = isAuthor
      ? authorCreateSchema.safeParse(raw)
      : categoryCreateSchema.safeParse(raw);

    if (!checked.success) {
      const field = String(checked.error.issues[0]?.path[0] ?? "");
      setMessage(
        field === "slug"
          ? ui.invalidSlug
          : field === "avatar_media_id"
            ? ui.invalidAvatar
            : ui.invalidInput,
      );
      return;
    }

    lock.current = true;
    let uploading = false;

    try {
      let payload: Record<string, unknown> = { ...checked.data };

      if (isAuthor && avatarFile) {
        uploading = true;
        setPhase("uploading");

        const media = await uploadProductImage(avatarFile);
        payload.avatar_media_id = media.id;

        // Retain the uploaded ID if saving fails; retry must not upload again.
        setDraft((current) => ({ ...current, avatar: media.id }));
        setAvatarFile(null);
        uploading = false;
      }

      if (record) {
        const previous = record as unknown as Record<string, unknown>;

        payload = Object.fromEntries(
          Object.entries(payload).filter(([key, value]) => previous[key] !== value),
        );

        if (Object.keys(payload).length === 0) {
          setMessage(ui.noChanges);
          return;
        }

        payload.version = record.version;
      }

      setPhase("saving");
      await saveEditorial(kind, payload, record?.id);

      if (!record) {
        await clearEditorialDraft(kind);
      }

      onSaved();
    } catch (error) {
      setMessage(
        uploading
          ? explainGenerationCoverUploadError(
              error,
              "بارگذاری تصویر نویسنده انجام نشد و اطلاعات نویسنده ذخیره نشد. ",
            )
          : editorialError(error, "write"),
      );
    } finally {
      lock.current = false;
      setPhase("idle");
    }
  }

  if (!draftReady) {
    return (
      <p role="status" className="p-6 text-muted">
        در حال بازیابی پیش‌نویس...
      </p>
    );
  }

  return (
    <section
      aria-label={record ? ui.edit : ui.add}
      className="rounded-2xl border border-brand/30 bg-surface p-5 shadow-sm sm:p-6"
    >
      <header className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-ink">
          {record ? ui.edit : ui.add} {isAuthor ? ui.author : ui.category}
        </h2>

        <button
          type="button"
          onClick={requestClose}
          disabled={busy}
          aria-label={`بازگشت به فهرست ${isAuthor ? ui.authors : ui.categories}`}
          title="بازگشت به فهرست"
          className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-border text-ink hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </button>
      </header>

      {draftWarning && !record && (
        <p role="alert" className="mb-3 text-sm text-amber-700">
          ذخیره محلی پیش‌نویس ممکن نشد؛ پیش از خروج اطلاعات را بررسی کنید.
        </p>
      )}

      <form className="space-y-5" onSubmit={(event) => void submit(event)} aria-busy={busy}>
        <EditorialFields
          kind={kind}
          draft={draft}
          disabled={busy}
          onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
        />

        {isAuthor && (
          <fieldset disabled={busy} className="max-w-2xl space-y-3">
            <legend className="mb-2 text-sm font-medium text-ink">{ui.authorAvatar}</legend>

            <GenerationCoverPicker
              file={avatarFile}
              mediaId={draft.avatar}
              disabled={busy}
              imageLabel="تصویر نویسنده"
              helpText="PNG، JPEG یا WebP، حداکثر ۵ مگابایت. تصویر هنگام ذخیرهٔ نویسنده بارگذاری می‌شود. حذف تصویر از این فرم، فایل رسانه را از سرور حذف نمی‌کند."
              onSelect={(file) => {
                setAvatarFile(file);
                setMessage("");
              }}
              onRemove={() => {
                setAvatarFile(null);
                setDraft((current) => ({ ...current, avatar: "" }));
                setMessage("");
              }}
            />
          </fieldset>
        )}

        {phase === "uploading" && (
          <p role="status" className="text-sm text-brand">
            در حال بارگذاری تصویر نویسنده…
          </p>
        )}

        {message && (
          <p role="alert" className="text-sm leading-7 text-red-700">
            {message}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 cursor-pointer rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? ui.saving : ui.save}
          </button>

          <button
            type="button"
            onClick={requestClose}
            disabled={busy}
            className="min-h-11 cursor-pointer rounded-xl border border-border px-5 py-2 text-sm text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            {ui.cancel}
          </button>
        </div>
      </form>

      {unsavedDialog}
    </section>
  );
}
