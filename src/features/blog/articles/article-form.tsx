"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUnsavedNavigation } from "@/features/admin-shell/hooks/use-unsaved-navigation";
import { getArticle } from "./client";
import { articleContentSchema, emptyArticleContent, type ArticleContent } from "./content";
import type { ArticleDetail } from "./schema";
import {
  empty,
  fieldsFrom,
  errorMessage,
  suggestedSlug,
  type Fields,
  type SaveStatus,
} from "./article-form-utils";
import { useArticleSave } from "./use-article-save";
import { useUnsavedChangesGuard } from "./use-unsaved-changes-guard";
import { ArticleFormView } from "./article-form-view";

export function ArticleForm({ id }: { id?: string }) {
  const router = useRouter();

  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [fields, setFields] = useState<Fields>({ ...empty });
  const [content, setContent] = useState<ArticleContent>(emptyArticleContent);

  const [slugManual, setSlugManual] = useState(Boolean(id));
  const [loading, setLoading] = useState(Boolean(id));
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [uncertainCreate, setUncertainCreate] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [serverConflict, setServerConflict] = useState<ArticleDetail | null>(null);
  const discardedRef = useRef(false);
  const requestLock = useRef(false);
  const editCounter = useRef(0);

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    setLoading(true);

    void getArticle(id, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;

        const loaded = articleContentSchema.safeParse(data.draft.content);

        if (!loaded.success) {
          setError(
            "محتوای مقاله با ویرایشگر سازگار نیست؛ برای جلوگیری از حذف داده، ویرایش متوقف شد.",
          );
          setLoading(false);
          return;
        }

        const storageKey = `frant:article-edit:v1:${id}`;
        let localFields = fieldsFrom(data);
        let localContent = loaded.data;
        let restored = false;
        let versionConflict = false;

        try {
          const raw = window.localStorage.getItem(storageKey);

          if (raw) {
            const draft = JSON.parse(raw) as {
              baseVersion?: number;
              fields?: Fields;
              content?: ArticleContent;
            };

            const hasFields =
              draft.fields &&
              typeof draft.fields.title === "string" &&
              typeof draft.fields.slug === "string";

            const hasContent =
              draft.content &&
              draft.content.schema_version === 1 &&
              Array.isArray(draft.content.blocks) &&
              draft.content.blocks.length <= 200;

            if (hasFields && hasContent) {
              localFields = draft.fields as Fields;
              localContent = draft.content as ArticleContent;
              restored = true;
              versionConflict = draft.baseVersion !== data.version;
            }
          }
        } catch {
          // Invalid browser storage must never replace server data.
        }

        setArticle(data);
        setFields(localFields);
        setContent(localContent);

        if (versionConflict) {
          setServerConflict(data);
          setSaveStatus("conflict");
          setError(
            "نسخه سرور تغییر کرده است. پیش‌نویس شما حفظ شد؛ قبل از ذخیره تعارض را بررسی کنید.",
          );
        } else {
          setSaveStatus(restored ? "dirty" : "saved");
        }
        setSlugManual(true);
        setLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;

        setError(errorMessage(cause, "read"));
        setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  function markDirty() {
    editCounter.current += 1;
    setSaved(false);
    setSaveStatus((current) =>
      current === "uncertain" || current === "conflict" ? current : "dirty",
    );
  }

  function change(patch: Partial<Fields>) {
    setFields((current) => ({ ...current, ...patch }));
    markDirty();
  }

  function changeTitle(value: string) {
    setFields((current) => ({
      ...current,
      title: value,
      slug: !id && !slugManual ? suggestedSlug(value) : current.slug,
    }));

    markDirty();
  }

  const submit = useArticleSave({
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
  });

  // Unsaved edits are kept in the browser, not in a server revision.
  const unsaved = saveStatus !== "saved";

  useEffect(() => {
    if (!id || !article || loading || discardedRef.current) {
      return;
    }

    const key = `frant:article-edit:v1:${id}`;

    try {
      if (saveStatus === "saved") {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(
          key,
          JSON.stringify({
            baseVersion: article.version,
            fields,
            content,
          }),
        );
      }
    } catch {
      // Browser storage may be unavailable or full.
      // Editing in memory remains available.
    }
  }, [id, article, fields, content, loading, saveStatus]);

  useUnsavedChangesGuard(unsaved);

  const unsavedNavigation = useUnsavedNavigation(unsaved, () => {
    if (!id) {
      return;
    }

    // Never allow a discarded edit draft to
    // be restored on the next visit.
    discardedRef.current = true;

    window.localStorage.removeItem(`frant:article-edit:v1:${id}`);
  });

  async function reviewServer() {
    if (!id || requestLock.current || busy) return;

    setBusy(true);

    try {
      // FIX 2: getArticle requires BOTH id and AbortSignal.
      const fresh = await getArticle(id, new AbortController().signal);

      setServerConflict(fresh);
      setSaveStatus("conflict");

      setError("نسخه سرور دریافت شد؛ داده‌های محلی همچنان حفظ شده‌اند.");
    } catch {
      setError("دریافت آخرین نسخه سرور ناموفق بود؛ داده‌های محلی حفظ شده‌اند.");
    } finally {
      setBusy(false);
    }
  }

  function reapplyLocal() {
    if (
      !serverConflict ||
      !window.confirm(
        "با توجه به مقایسه، تغییرات محلی روی نسخه جدید اعمال شوند؟ این کار ممکن است تغییرات مدیر دیگر را بازنویسی کند.",
      )
    ) {
      return;
    }

    setArticle(serverConflict);
    setServerConflict(null);

    editCounter.current += 1;

    setSaveStatus("dirty");
    setError("");
  }

  function acceptServerVersion() {
    if (
      !serverConflict ||
      !window.confirm("تغییرات ذخیره‌نشده کنار گذاشته و نسخه سرور بارگذاری شود؟")
    ) {
      return;
    }

    const parsed = articleContentSchema.safeParse(serverConflict.draft.content);

    if (!parsed.success) {
      setError("محتوای سرور نامعتبر است؛ داده‌های محلی حفظ شده‌اند.");

      return;
    }

    setArticle(serverConflict);
    setFields(fieldsFrom(serverConflict));
    setContent(parsed.data);

    setServerConflict(null);
    setSaveStatus("saved");
    setSaved(true);
    setError("");
  }

  return (
    <>
      <ArticleFormView
        id={id}
        article={article}
        fields={fields}
        content={content}
        loading={loading}
        busy={busy}
        error={error}
        saved={saved}
        uncertainCreate={uncertainCreate}
        saveStatus={saveStatus}
        serverConflict={serverConflict}
        setSlugManual={setSlugManual}
        setContent={setContent}
        change={change}
        changeTitle={changeTitle}
        markDirty={markDirty}
        submit={submit}
        reviewServer={reviewServer}
        reapplyLocal={reapplyLocal}
        acceptServerVersion={acceptServerVersion}
      />
      {unsavedNavigation.dialog}
    </>
  );
}

// Set-Location 'C:\Users\Sam-Tech\Videos\bakend-fr'
// npm run build
// if ($LASTEXITCODE -eq 0) {
//     npm start
// }

// Set-Location 'C:\Users\Sam-Tech\Videos\bakend-fr'
// npm run blog:worker
// Set-Location -LiteralPath 'C:\Users\Sam-Tech\Videos\bakend-fr'
