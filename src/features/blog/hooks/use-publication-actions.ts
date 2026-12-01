"use client";

import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useRouter } from "next/navigation";

import { getArticle } from "../articles/client";

import {
  changePublication,
  deleteSavedArticle,
  validateSavedArticle,
  PublicationRequestError,
} from "../articles/publication-client";

import { publicationStateSchema, type PublicationValidation } from "../articles/publication-schema";

import {
  actionError,
  uncertain,
  confirmAction,
  type Action,
} from "../articles/publication-messages";

import type { ArticleDetail } from "../articles/schema";

type Options = {
  id: string;
  article: ArticleDetail | null;
  validation: PublicationValidation | null;
  loading: boolean;
  locked: boolean;
  scheduleLocal: string;
  reason: string;

  confirmSchedule?: (when: string, article: ArticleDetail) => Promise<boolean>;

  setArticle: Dispatch<SetStateAction<ArticleDetail | null>>;

  setValidation: Dispatch<SetStateAction<PublicationValidation | null>>;

  setLocked: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string>>;
};

export function usePublicationActions({
  id,
  article,
  validation,
  loading,
  locked,
  scheduleLocal,
  reason,
  confirmSchedule,
  setArticle,
  setValidation,
  setLocked,
  setError,
}: Options) {
  const router = useRouter();
  const actionLock = useRef(false);
  const [busy, setBusy] = useState(false);

  async function run(action: Action) {
    if (
      !article ||
      !validation ||
      article.id !== id ||
      busy ||
      loading ||
      locked ||
      actionLock.current
    ) {
      return;
    }

    actionLock.current = true;

    let mutationStarted = false;

    setBusy(true);
    setError("");

    try {
      const fresh = await getArticle(id, new AbortController().signal);

      if (
        fresh.id !== id ||
        fresh.id !== article.id ||
        fresh.status !== article.status ||
        fresh.published_revision_id !== article.published_revision_id ||
        fresh.scheduled_revision_id !== article.scheduled_revision_id ||
        fresh.scheduled_at !== article.scheduled_at ||
        fresh.version !== article.version ||
        fresh.working_revision_id !== article.working_revision_id
      ) {
        setLocked(true);
        setArticle(null);
        setValidation(null);
        setError("نسخه سرور تغییر کرده است؛ دوباره بارگذاری و بررسی کنید.");
        return;
      }

      if (!publicationStateSchema.safeParse(fresh).success) {
        setLocked(true);
        setArticle(null);
        setValidation(null);
        setError("وضعیت سرور قابل تأیید نیست؛ عملیات ارسال نشد.");
        return;
      }

      if (action === "delete") {
        if (fresh.status === "published" || fresh.scheduled_revision_id !== null) {
          setError("قبل از حذف، انتشار و زمان‌بندی را لغو کنید.");
          return;
        }

        if (reason.trim().length < 1 || reason.trim().length > 1000) {
          setError("دلیل حذف باید بین ۱ تا ۱۰۰۰ نویسه باشد.");
          return;
        }
      }

      let scheduleIso: string | undefined;

      if (action === "schedule") {
        const date = new Date(scheduleLocal);

        if (
          !scheduleLocal ||
          !Number.isFinite(date.getTime()) ||
          date.getTime() <= Date.now() + 120000
        ) {
          setError("زمان انتشار باید معتبر و دست‌کم دو دقیقه بعد از اکنون باشد.");
          return;
        }

        scheduleIso = date.toISOString();
      }

      if (action === "publish" || action === "schedule") {
        const checked = await validateSavedArticle(id);

        setValidation(checked);

        if (!checked.valid || checked.errors.length > 0) {
          setError("سرور این نسخه ذخیره‌شده را آماده انتشار نمی‌داند.");
          return;
        }
      }

      const approved =
        action === "schedule" && confirmSchedule && scheduleIso
          ? await confirmSchedule(scheduleIso, fresh)
          : confirmAction(action, fresh, scheduleIso);

      if (!approved) {
        return;
      }

      // A custom dialog is asynchronous, unlike window.confirm.
      // Recheck the server state before mutating anything.
      if (action === "schedule" && confirmSchedule) {
        const latest = await getArticle(id, new AbortController().signal);

        if (
          !publicationStateSchema.safeParse(latest).success ||
          latest.id !== fresh.id ||
          latest.version !== fresh.version ||
          latest.status !== fresh.status ||
          latest.working_revision_id !== fresh.working_revision_id ||
          latest.published_revision_id !== fresh.published_revision_id ||
          latest.scheduled_revision_id !== fresh.scheduled_revision_id ||
          latest.scheduled_at !== fresh.scheduled_at ||
          latest.schedule_error?.code !== fresh.schedule_error?.code ||
          latest.schedule_error?.at !== fresh.schedule_error?.at
        ) {
          setLocked(true);
          setArticle(null);
          setValidation(null);
          setError(
            "وضعیت مقاله هنگام تأیید تغییر کرده است؛ " + "اطلاعات سرور را دوباره بررسی کنید.",
          );
          return;
        }
      }

      if (action === "delete") {
        mutationStarted = true;

        const result = await deleteSavedArticle(id, fresh.version, reason.trim());

        if (!result.deleted || result.id !== fresh.id) {
          setLocked(true);
          setError("پاسخ حذف قابل تأیید نیست؛ قبل از تکرار وضعیت سرور را بررسی کنید.");
          return;
        }

        router.replace("/blog/articles");
        return;
      }

      const body =
        action === "publish" || action === "schedule"
          ? {
              version: fresh.version,
              revision_id: fresh.working_revision_id,
              ...(action === "schedule" ? { scheduled_at: scheduleIso } : {}),
            }
          : {
              version: fresh.version,
            };

      mutationStarted = true;

      const result = await changePublication(id, action, body);

      const confirmed = await getArticle(id, new AbortController().signal);

      if (
        result.id !== fresh.id ||
        confirmed.id !== result.id ||
        confirmed.version !== result.version ||
        confirmed.status !== result.status ||
        confirmed.published_revision_id !== result.published_revision_id ||
        confirmed.scheduled_revision_id !== result.scheduled_revision_id
      ) {
        setLocked(true);
        setArticle(null);
        setValidation(null);
        setError("پاسخ عملیات و جزئیات نهایی سرور سازگار نیستند؛ وضعیت را بررسی کنید.");
        return;
      }

      window.location.reload();
    } catch (cause) {
      setLocked(true);
      setArticle(null);
      setValidation(null);
      setError(actionError(cause));

      if (
        mutationStarted ||
        uncertain(cause) ||
        (cause instanceof PublicationRequestError && cause.status === 409)
      ) {
        setLocked(true);
        setError("نتیجه عملیات نیازمند بررسی است؛ قبل از تکرار، وضعیت سرور را دوباره دریافت کنید.");
      }
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  return { busy, run };
}
