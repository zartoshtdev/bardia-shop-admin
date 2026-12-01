"use client";
import interactions from "../components/blog-interactions.module.css";

import {
  isBrowserOffline,
  useBrowserOnline,
  offlineMessage,
  connectionErrorMessage,
} from "./generation-connectivity";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/shared/lib/api/api-error";
import { createGeneration, fetchJob, safeJobError, updateJob } from "./client";
import type { GenerationInput, JobDetail } from "./contracts";
import {
  beginRecovery,
  clearRecovery,
  loadRecovery,
  saveRecovery,
  type Recovery,
} from "./recovery";
import { GenerationForm } from "./generation-form";
import { GenerationActivityPanel } from "./generation-activity-panel";
import { GeneratedDraftStage } from "./generated-draft-stage";
import { useLastGeneratedDraft } from "./use-last-generated-draft";

type Notice = {
  tone: "ok" | "error";
  text: string;
};

const ended = (status: string) => ["succeeded", "failed", "cancelled"].includes(status);

const reasons: Record<string, string> = {
  DAILY_CALL_LIMIT: "سقف روزانه تولید مقاله تکمیل شده است.",
  AI_RATE_OR_QUOTA_LIMIT: "سرویس هوش مصنوعی به محدودیت درخواست یا سهمیه رسیده است.",
  AI_BILLING_BLOCKED: "دسترسی سرویس هوش مصنوعی به دلیل محدودیت حساب مسدود شده است.",
  AI_NETWORK_ERROR: "ارتباط با سرویس هوش مصنوعی برقرار نشد.",
  WORKER_STOPPED: "پردازشگر تولید مقاله متوقف شده است.",
  WORKER_LEASE_EXPIRED: "زمان پردازش درخواست به پایان رسیده است.",
  AI_INVALID_JSON: "پاسخ هوش مصنوعی ساختار معتبری ندارد.",
  AI_INCOMPLETE_OUTPUT: "پاسخ هوش مصنوعی ناقص است.",
  AI_EMPTY_RESPONSE: "هوش مصنوعی پاسخی ارسال نکرده است.",
  AI_RESPONSE_TOO_LARGE: "حجم پاسخ هوش مصنوعی از حد مجاز بیشتر است.",
  AI_OUTPUT_OR_STORAGE_INVALID: "اعتبارسنجی یا ذخیره مقاله تولیدشده ناموفق بود.",
};

function failedText(code: string | null): string {
  if (code && reasons[code]) {
    return reasons[code];
  }

  if (code?.startsWith("AI_HTTP_")) {
    return "سرویس هوش مصنوعی پاسخ ناموفق ارسال کرد.";
  }

  return "تولید مقاله ناموفق بود؛ اطلاعات فرم حفظ شده " + "و امکان ثبت درخواست جدید وجود دارد.";
}

function uncertain(error: unknown): boolean {
  return (
    !(error instanceof ApiError) ||
    error.status === null ||
    error.status >= 500 ||
    error.code === "TIMEOUT" ||
    error.code === "NETWORK_ERROR"
  );
}

export function GenerationStudio({ recoveryScope }: { recoveryScope: string }) {
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<Recovery | null>(null);
  const [job, setJob] = useState<JobDetail | null>(null);
  const [sending, setSending] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [notice, setNotice] = useState<Notice | null>(null);
  const { draftId, rememberDraft } = useLastGeneratedDraft(recoveryScope);

  const [restore, setRestore] = useState<{
    version: number;
    input: GenerationInput;
  } | null>(null);

  const [formKey, setFormKey] = useState(0);

  const online = useBrowserOnline();
  const lock = useRef(false);
  const liveId = useRef<string | null>(null);

  // Temporary success/error messages.
  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => setNotice(null), 6500);

    return () => window.clearTimeout(timer);
  }, [notice]);

  const accept = useCallback(
    (result: JobDetail) => {
      if (ended(result.status)) {
        clearRecovery(recoveryScope);

        liveId.current = null;

        setPending(null);
        setJob(null);

        if (result.status === "failed") {
          setNotice({
            tone: "error",
            text: failedText(result.error_code),
          });
        }

        if (result.status === "succeeded") {
          if (result.article_id) {
            rememberDraft(result.article_id, result.updated_at);

            setNotice({
              tone: "ok",
              text: "پیش‌نویس مقاله با موفقیت ایجاد شد.",
            });
          } else {
            setNotice({
              tone: "error",
              text: "تولید موفق گزارش شد، اما شناسه " + "پیش‌نویس دریافت نشد.",
            });
          }
        }

        // IMPORTANT:
        // Do not clear the form after success or failure.
        return;
      }

      liveId.current = result.id;
      setJob(result);
    },
    [recoveryScope, rememberDraft],
  );

  // Recover uncertain or ongoing requests.
  useEffect(() => {
    try {
      const saved = loadRecovery(recoveryScope);

      setReady(true);

      if (!saved) return;

      setPending(saved);

      setRestore({
        version: Date.now(),
        input: saved.snapshot,
      });

      if (saved.jobId) {
        liveId.current = saved.jobId;

        if (isBrowserOffline()) return;
        void fetchJob(saved.jobId)
          .then(accept)
          .catch((error: unknown) => {
            setNotice({
              tone: "error",
              text: connectionErrorMessage(error) ?? safeJobError(error),
            });
          });
      }
    } catch {
      setReady(true);

      setNotice({
        tone: "error",
        text: "بازیابی درخواست در این مرورگر امکان‌پذیر نیست.",
      });
    }
  }, [recoveryScope, accept]);

  // Automatic job status updates.
  useEffect(() => {
    if (!job || ended(job.status) || !online) return;

    const id = job.id;
    const controller = new AbortController();

    let inFlight = false;

    const timer = window.setInterval(() => {
      if (document.hidden || lock.current || inFlight || isBrowserOffline()) {
        return;
      }

      inFlight = true;

      void fetchJob(id, controller.signal)
        .then((fresh) => {
          if (!controller.signal.aborted && liveId.current === id) {
            accept(fresh);
          }
        })
        .catch(() => {
          // Preserve last known state.
          // Next poll can recover.
        })
        .finally(() => {
          inFlight = false;
        });
    }, 2500);

    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [job?.id, job?.status, online, accept]);

  async function send(record: Recovery) {
    if (isBrowserOffline()) {
      setNotice({
        tone: "error",
        text: offlineMessage,
      });
      return;
    }

    if (lock.current) return;

    lock.current = true;

    setSending(true);
    setNotice(null);

    try {
      const created = await createGeneration(record.snapshot, record.key);

      const tracked = {
        ...record,
        jobId: created.id,
      };

      setPending(tracked);

      try {
        saveRecovery(recoveryScope, tracked);
      } catch {
        setNotice({
          tone: "error",
          text: "درخواست ثبت شد اما ذخیره اطلاعات بازیابی " + "در مرورگر ممکن نشد.",
        });
      }

      accept(created);
    } catch (error) {
      setNotice({
        tone: "error",
        text: connectionErrorMessage(error) ?? safeJobError(error),
      });

      if (!uncertain(error)) {
        clearRecovery(recoveryScope);
        setPending(null);
      }

      // For uncertain network outcomes, keep the
      // ORIGINAL idempotency key and request snapshot.
    } finally {
      lock.current = false;
      setSending(false);
    }
  }

  async function create(input: GenerationInput) {
    if (isBrowserOffline()) {
      setNotice({
        tone: "error",
        text: offlineMessage,
      });
      return;
    }

    if (!ready || lock.current || job || pending) {
      return;
    }

    const record = beginRecovery(input);

    try {
      saveRecovery(recoveryScope, record);
    } catch {
      setNotice({
        tone: "error",
        text: "امکان ذخیره امن درخواست وجود ندارد؛ " + "تولید آغاز نشد.",
      });

      return;
    }

    setPending(record);

    await send(record);
  }

  async function cancel() {
    if (isBrowserOffline()) {
      setNotice({
        tone: "error",
        text: offlineMessage,
      });
      return;
    }

    if (!job || ended(job.status) || lock.current) {
      return;
    }

    const id = job.id;

    lock.current = true;

    setCancelling(true);

    try {
      accept(await updateJob(id, "cancel"));
    } catch (error) {
      setNotice({
        tone: "error",
        text: "لغو درخواست ناموفق بود. " + (connectionErrorMessage(error) ?? safeJobError(error)),
      });

      try {
        if (liveId.current === id && !isBrowserOffline()) {
          accept(await fetchJob(id));
        }
      } catch {
        // Keep polling.
      }
    } finally {
      lock.current = false;
      setCancelling(false);
    }
  }

  // Explicit form reset only.
  function clearForm() {
    if (lock.current || job || pending || sending || cancelling) {
      return;
    }

    setRestore(null);

    // Remount clears all local form states,
    // including an unuploaded featured image.
    setFormKey((key) => key + 1);

    setNotice(null);
  }

  const sawOffline = useRef(isBrowserOffline());

  useEffect(() => {
    if (!online) {
      sawOffline.current = true;
      return;
    }

    if (!sawOffline.current) return;

    sawOffline.current = false;

    if (!pending?.jobId || job || isBrowserOffline()) {
      return;
    }

    const id = pending.jobId;
    const controller = new AbortController();

    void fetchJob(id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted && !isBrowserOffline() && liveId.current === id) {
          accept(result);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !isBrowserOffline()) {
          setNotice({
            tone: "error",
            text:
              connectionErrorMessage(error) ?? connectionErrorMessage(error) ?? safeJobError(error),
          });
        }
      });

    return () => controller.abort();
  }, [online, pending?.jobId, job?.id, accept]);

  const unresolved = Boolean(pending && !pending.jobId);

  const working = sending || Boolean(job) || Boolean(pending);

  const disabled = !ready || working || cancelling;

  const quotaExhausted = job?.status === "retry_waiting" && job.error_code === "DAILY_CALL_LIMIT";

  return (
    <div dir="rtl" className={`space-y-6 ${interactions.scope}`}>
      <header>
        <h1 className="text-2xl font-bold">تولید مقاله با هوش مصنوعی</h1>
      </header>

      <GenerationForm
        key={formKey}
        disabled={disabled || !online}
        onSubmit={create}
        restore={restore}
        onClear={clearForm}
      />

      {unresolved && !sending && pending && (
        <div
          className="
            rounded-xl border border-amber-300
            bg-amber-50 p-4 text-sm text-amber-900
          "
        >
          <p>نتیجه درخواست قبلی نامشخص است. بازیابی برای جلوگیری از تولید تکراری ضروری است.</p>

          <button
            type="button"
            className="
              mt-2 rounded-lg border
              border-amber-400 px-4 py-2
            "
            onClick={() => void send(pending)}
          >
            بازیابی همان درخواست
          </button>
        </div>
      )}

      {!online && (
        <div
          role="alert"
          className="
            rounded-xl border border-red-300
            bg-red-50 p-4 text-sm leading-7 text-red-900
          "
        >
          <strong>اتصال اینترنت قطع است.</strong> تا بازگشت اتصال، هیچ درخواست تولید، بارگذاری
          تصویر، لغو یا بررسی وضعیت ارسال نمی‌شود. اطلاعات فرم و درخواست قبلی محفوظ است. پس از
          اتصال، بررسی وضعیت ادامه می‌یابد.
        </div>
      )}

      <GenerationActivityPanel
        notice={notice}
        offline={!online}
        active={working}
        quotaExhausted={Boolean(quotaExhausted)}
        availableAt={quotaExhausted ? (job?.available_at ?? null) : null}
        canCancel={Boolean(job && !ended(job.status)) && !sending}
        cancelling={cancelling}
        onCancel={() => void cancel()}
      />

      {draftId && <GeneratedDraftStage articleId={draftId} />}
    </div>
  );
}
