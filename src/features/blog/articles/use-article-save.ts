"use client";

import type { Dispatch, FormEvent, RefObject, SetStateAction } from "react";

import { ApiError } from "@/shared/lib/api/api-error";
import { getArticle, saveArticle } from "./client";

import { metadataSchema, type ArticleDetail } from "./schema";

import { articleContentSchema, type ArticleContent } from "./content";

import { t } from "./copy";

import {
  fieldsFrom,
  payloadOf,
  errorMessage,
  type Fields,
  type SaveStatus,
} from "./article-form-utils";

type Props = {
  id?: string;

  router: {
    push(href: string): void;
    refresh(): void;
  };

  article: ArticleDetail | null;
  fields: Fields;
  content: ArticleContent;

  busy: boolean;
  loading: boolean;
  uncertainCreate: boolean;

  serverConflict: ArticleDetail | null;
  saveStatus: SaveStatus;

  requestLock: RefObject<boolean>;
  editCounter: RefObject<number>;

  setError: Dispatch<SetStateAction<string>>;
  setSaved: Dispatch<SetStateAction<boolean>>;
  setSaveStatus: Dispatch<SetStateAction<SaveStatus>>;
  setBusy: Dispatch<SetStateAction<boolean>>;
  setArticle: Dispatch<SetStateAction<ArticleDetail | null>>;
  setFields: Dispatch<SetStateAction<Fields>>;
  setContent: Dispatch<SetStateAction<ArticleContent>>;
  setServerConflict: Dispatch<SetStateAction<ArticleDetail | null>>;
  setUncertainCreate: Dispatch<SetStateAction<boolean>>;
};

export function useArticleSave({
  id,
  router,
  article,
  fields,
  content,
  busy,
  loading,
  uncertainCreate,
  serverConflict,
  saveStatus,
  requestLock,
  editCounter,
  setError,
  setSaved,
  setSaveStatus,
  setBusy,
  setArticle,
  setFields,
  setContent,
  setServerConflict,
  setUncertainCreate,
}: Props) {
  async function submit(event?: FormEvent<HTMLFormElement>, mode: "manual" | "auto" = "manual") {
    event?.preventDefault();

    if (mode === "auto" && !id) return;

    if (
      requestLock.current ||
      busy ||
      loading ||
      uncertainCreate ||
      serverConflict ||
      saveStatus === "conflict" ||
      saveStatus === "uncertain"
    ) {
      return;
    }

    const startedAtEdit = editCounter.current;

    if (mode === "manual") {
      setError("");
    }

    setSaved(false);

    const metadata = metadataSchema.safeParse(payloadOf(fields));

    if (!metadata.success) {
      const path = String(metadata.error.issues[0]?.path[0] ?? "");

      if (mode === "manual") {
        setError(
          path === "slug"
            ? t.invalidSlug
            : path === "cover_media_id"
              ? t.invalidMediaId
              : t.invalidData,
        );
      }

      setSaveStatus("invalid");
      return;
    }

    const checkedContent = articleContentSchema.safeParse(content);

    if (!checkedContent.success) {
      if (mode === "manual") {
        setError("بلوک‌های ناقص یا نامعتبر را اصلاح کنید.");
      }

      setSaveStatus("invalid");
      return;
    }

    let payload: Record<string, unknown> = {
      ...metadata.data,
    };

    if (article) {
      const before = payloadOf(fieldsFrom(article));

      payload = Object.fromEntries(
        Object.entries(payload).filter(([key, value]) => before[key] !== value),
      );

      const baseContent = articleContentSchema.safeParse(article.draft.content);

      if (!baseContent.success) {
        setError("محتوای مبنا نامعتبر است؛ برای جلوگیری از حذف داده، ذخیره مسدود شد.");

        setSaveStatus("invalid");
        return;
      }

      if (JSON.stringify(checkedContent.data) !== JSON.stringify(baseContent.data)) {
        payload.content = checkedContent.data;
      }

      if (Object.keys(payload).length === 0) {
        if (mode === "manual") {
          setError(t.noChanges);
        }

        setSaveStatus("saved");
        return;
      }

      payload.version = article.version;
    } else {
      payload.content = checkedContent.data;
    }

    requestLock.current = true;

    setBusy(true);
    setSaveStatus("saving");

    try {
      const updated = await saveArticle(payload, id);

      if (!id) {
        router.push(`/blog/articles/${updated.id}`);
        return;
      }

      const confirmed = articleContentSchema.safeParse(updated.draft.content);

      if (!confirmed.success) {
        setError("پاسخ ذخیره معتبر نیست؛ نتیجه را قبل از تکرار بررسی کنید.");

        setSaveStatus("uncertain");
        return;
      }

      // Never increment a server version locally.
      setArticle(updated);

      // Preserve edits made while the request was in flight.
      if (editCounter.current === startedAtEdit) {
        setFields(fieldsFrom(updated));
        setContent(confirmed.data);
        setSaved(true);
        setSaveStatus("saved");
      } else {
        setSaveStatus("dirty");
      }

      router.refresh();
    } catch (cause) {
      const message = errorMessage(cause);

      setError(message);

      if (id && cause instanceof ApiError && cause.code === "VERSION_CONFLICT") {
        setSaveStatus("conflict");

        try {
          // FIX 1: getArticle requires BOTH id and AbortSignal.
          const fresh = await getArticle(id, new AbortController().signal);

          setServerConflict(fresh);
        } catch {
          // Preserve local edits; comparison can be retried.
        }
      } else if (message === t.uncertainSave) {
        setSaveStatus("uncertain");
      } else {
        setSaveStatus("failed");
      }

      if (!id && message === t.uncertainSave) {
        setUncertainCreate(true);
      }
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }

  return submit;
}
