"use client";

import { ApiError } from "@/shared/lib/api/api-error";
import { browserApi, type BrowserApiOptions } from "@/shared/lib/api/browser-client";

import {
  publicationIdSchema,
  publicationPreviewSchema,
  publicationValidationSchema,
  publicationStateSchema,
  publicationDeleteResultSchema,
  type PublicationAction,
  type PublicationPreview,
  type PublicationValidation,
  type PublicationState,
} from "./publication-schema";

export class PublicationRequestError extends ApiError {
  constructor(status: number | null, code: string | null, field: string | null = null) {
    super({
      status,
      code,
      field,
      message: "Article publication request failed.",
    });

    this.name = "PublicationRequestError";
  }
}

function base(id: string): string {
  return `/api/admin/articles/${publicationIdSchema.parse(id)}`;
}

async function request<T>(
  url: string,
  schema: {
    safeParse(raw: unknown): { success: true; data: T } | { success: false };
  },
  options: BrowserApiOptions = {},
): Promise<T> {
  let payload: unknown;

  try {
    payload = await browserApi<unknown>(url, options);
  } catch (error) {
    if (error instanceof ApiError) {
      throw new PublicationRequestError(error.status, error.code, error.field);
    }

    throw error;
  }

  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    throw new PublicationRequestError(502, "INVALID_RESPONSE");
  }

  return parsed.data;
}

function post(body: unknown): BrowserApiOptions {
  return {
    method: "POST",
    json: body,
  };
}

export function getSavedPreview(id: string, signal?: AbortSignal): Promise<PublicationPreview> {
  return request(`${base(id)}/preview`, publicationPreviewSchema, { signal });
}

export function validateSavedArticle(
  id: string,
  signal?: AbortSignal,
): Promise<PublicationValidation> {
  return request(`${base(id)}/validate`, publicationValidationSchema, { ...post({}), signal });
}

export function changePublication(
  id: string,
  action: PublicationAction,
  body: unknown,
): Promise<PublicationState> {
  const suffix = action === "cancel" ? "schedule/cancel" : action;

  return request(`${base(id)}/${suffix}`, publicationStateSchema, post(body));
}

export function deleteSavedArticle(id: string, version: number, reason: string) {
  return request(base(id), publicationDeleteResultSchema, {
    ...post({ version, reason }),
    method: "DELETE",
  });
}
