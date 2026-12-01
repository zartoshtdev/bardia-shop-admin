"use client";

import {
  revisionIdSchema,
  revisionPageSchema,
  revisionDetailSchema,
  restoreResponseSchema,
  type RevisionPage,
  type RevisionDetail,
} from "./revision-schema";

export class RevisionRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | null,
  ) {
    super("Article revision request failed.");
    this.name = "RevisionRequestError";
  }
}

function path(id: string, revisionId?: string) {
  const base = `/api/admin/articles/${revisionIdSchema.parse(id)}/revisions`;

  return revisionId ? `${base}/${revisionIdSchema.parse(revisionId)}` : base;
}

async function read<T>(
  url: string,
  schema: {
    safeParse(value: unknown): { success: true; data: T } | { success: false };
  },
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "same-origin",
    ...options,
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error =
      payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};

    throw new RevisionRequestError(
      response.status,
      typeof error.code === "string" ? error.code : null,
    );
  }

  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    throw new RevisionRequestError(502, "INVALID_RESPONSE");
  }

  return parsed.data;
}

export function listRevisions(
  id: string,
  page = 1,
  sort: "newest" | "oldest" = "newest",
  signal?: AbortSignal,
): Promise<RevisionPage> {
  const query = new URLSearchParams({
    page: String(page),
    limit: "20",
    sort,
  });

  return read(`${path(id)}?${query}`, revisionPageSchema, { signal });
}

export function getRevision(
  id: string,
  revisionId: string,
  signal?: AbortSignal,
): Promise<RevisionDetail> {
  return read(path(id, revisionId), revisionDetailSchema, { signal });
}

export function restoreRevision(id: string, revisionId: string, version: number) {
  return read(`${path(id, revisionId)}/restore`, restoreResponseSchema, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-requested-with": "XMLHttpRequest",
    },
    body: JSON.stringify({ version }),
  });
}
