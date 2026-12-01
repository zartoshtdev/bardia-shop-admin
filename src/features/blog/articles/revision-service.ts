import "server-only";
import { ApiError } from "@/shared/lib/api/api-error";
import { backendRequest } from "@/server/api/backend-client";
import {
  revisionIdSchema,
  revisionQuerySchema,
  revisionPageSchema,
  revisionDetailSchema,
  restoreBodySchema,
  restoreResponseSchema,
} from "./revision-schema";

function verify<T>(
  schema: {
    safeParse(value: unknown): { success: true; data: T } | { success: false };
  },
  raw: unknown,
): T {
  const result = schema.safeParse(raw);

  if (!result.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "Invalid article revisions response.",
    });
  }

  return result.data;
}

function base(articleId: string) {
  return `/api/admin/articles/${revisionIdSchema.parse(articleId)}/revisions`;
}

export async function listArticleRevisions(token: string, articleId: string, rawQuery: unknown) {
  const query = revisionQuerySchema.parse(rawQuery);

  const params = new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit),
    sort: query.sort,
  });

  const response = await backendRequest<unknown>(`${base(articleId)}?${params}`, {
    bearerToken: token,
  });

  return verify(revisionPageSchema, response);
}

export async function readArticleRevision(token: string, articleId: string, revisionId: string) {
  const response = await backendRequest<unknown>(
    `${base(articleId)}/${revisionIdSchema.parse(revisionId)}`,
    { bearerToken: token },
  );

  return verify(revisionDetailSchema, response);
}

export async function restoreArticleRevision(
  token: string,
  articleId: string,
  revisionId: string,
  raw: unknown,
) {
  const body = restoreBodySchema.parse(raw);

  const response = await backendRequest<unknown>(
    `${base(articleId)}/${revisionIdSchema.parse(revisionId)}/restore`,
    {
      bearerToken: token,
      method: "POST",
      json: body,
    },
  );

  return verify(restoreResponseSchema, response);
}
