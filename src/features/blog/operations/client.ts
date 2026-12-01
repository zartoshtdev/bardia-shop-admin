"use client";

import { isBrowserOffline } from "./generation-connectivity";

import { z } from "zod";
import { ApiError } from "@/shared/lib/api/api-error";
import { browserApi } from "@/shared/lib/api/browser-client";

import {
  deliveryPage,
  deliveryRetry,
  generationRequest,
  jobDetail,
  jobId,
  jobPage,
  type GenerationInput,
  type OperationQuery,
} from "./contracts";

function requireGenerationOnline(): void {
  if (isBrowserOffline()) {
    throw new ApiError({
      status: null,
      code: "NETWORK_ERROR",
      message: "Internet is offline.",
    });
  }
}

const jobs = "/api/admin/article-generation-jobs";
const events = "/api/admin/article-publication-events";

function parse<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  }

  return result.data;
}

function params(query: OperationQuery) {
  return new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit),
    sort: query.sort,
  });
}

export async function fetchJobs(query: OperationQuery, signal?: AbortSignal) {
  requireGenerationOnline();
  return parse(jobPage, await browserApi<unknown>(`${jobs}?${params(query)}`, { signal }));
}

export async function createGeneration(input: GenerationInput, key: string) {
  requireGenerationOnline();
  return parse(
    jobDetail,
    await browserApi<unknown>(jobs, {
      method: "POST",
      json: generationRequest.parse(input),
      headers: {
        "Idempotency-Key": jobId.parse(key),
      },
      timeoutMs: 20_000,
    }),
  );
}

export async function fetchJob(id: string, signal?: AbortSignal) {
  requireGenerationOnline();
  return parse(jobDetail, await browserApi<unknown>(`${jobs}/${jobId.parse(id)}`, { signal }));
}

export async function updateJob(id: string, action: "cancel" | "retry") {
  requireGenerationOnline();
  return parse(
    jobDetail,
    await browserApi<unknown>(`${jobs}/${jobId.parse(id)}/${action}`, {
      method: "POST",
      json: {},
    }),
  );
}

export async function fetchEvents(query: OperationQuery, signal?: AbortSignal) {
  return parse(deliveryPage, await browserApi<unknown>(`${events}?${params(query)}`, { signal }));
}

export async function retryDelivery(id: string) {
  return parse(
    deliveryRetry,
    await browserApi<unknown>(`${events}/${jobId.parse(id)}/retry`, {
      method: "POST",
      json: {},
    }),
  );
}

export function safeJobError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "درخواست ناموفق بود؛ لطفاً وضعیت سرور را بررسی کنید.";
  }

  if (error.status === 401) {
    return "نشست مدیریت منقضی شده است؛ دوباره وارد شوید.";
  }

  if (error.code === "TIMEOUT" || error.code === "NETWORK_ERROR") {
    return "نتیجه درخواست نامشخص است؛ برای جلوگیری از ایجاد تکراری، وضعیت یا همان درخواست را بازیابی کنید.";
  }

  if (error.code === "AI_DISABLED" || error.status === 503) {
    return "سرویس تولید هوش مصنوعی در حال حاضر در دسترس نیست.";
  }

  if (error.code === "DAILY_CALL_LIMIT") {
    return "سقف تلاش روزانه سرویس رسیده است؛ وضعیت صف را بررسی کنید.";
  }

  if (error.code === "AI_QUEUE_FULL") {
    return "صف تولید پر است؛ بعداً دوباره تلاش کنید.";
  }

  if (error.code === "IDEMPOTENCY_CONFLICT") {
    return "کلید درخواست با محتوای دیگری استفاده شده؛ درخواست اصلی را بازیابی کنید.";
  }

  if (error.code === "DRAFT_ALREADY_CREATED") {
    return "پیش‌نویس قبلاً ساخته شده است؛ مقاله را از تاریخچه باز کنید.";
  }

  if (error.code === "JOB_NOT_RETRYABLE") {
    return "این کار دیگر قابل تلاش مجدد نیست.";
  }

  if (error.status === 400) {
    return "ورودی‌ها نامعتبرند؛ فیلدها و مقادیر انتخاب‌شده را بررسی کنید.";
  }

  if (error.status === 409) {
    return "تعارضی در وضعیت جاری رخ داده؛ صفحه را به‌روز کنید.";
  }

  if (error.status === 429) {
    return "تعداد درخواست‌ها بیش از حد مجاز است.";
  }

  if (error.status === 404) {
    return "رکورد پیدا نشد یا حذف شده است.";
  }

  return "عملیات انجام نشد؛ وضعیت را دوباره بررسی کنید.";
}
