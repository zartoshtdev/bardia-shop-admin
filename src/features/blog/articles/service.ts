import "server-only";

import { z } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";

import { backendRequest } from "@/server/api/backend-client";

import { detailSchema, pageSchema, querySchema, updateSchema } from "./schema";

const base = "/api/admin/articles";

function articlePath(id: string) {
  const validId = z.uuid().parse(id);

  return `${base}/${validId}`;
}

function verify<T>(
  schema: {
    parse(value: unknown): T;
  },
  data: unknown,
): T {
  try {
    return schema.parse(data);
  } catch {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "Invalid article API response.",
    });
  }
}

export async function listArticles(token: string, input: unknown) {
  const query = querySchema.parse(input);

  const params = new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit),
    sort: query.sort,
  });

  if (query.q) {
    params.set("q", query.q);
  }

  if (query.status) {
    params.set("status", query.status);
  }

  if (query.author_id) {
    params.set("author_id", query.author_id);
  }

  if (query.category_id) {
    params.set("category_id", query.category_id);
  }

  const response = await backendRequest<unknown>(`${base}?${params.toString()}`, {
    bearerToken: token,
  });

  return verify(pageSchema, response);
}

export async function getArticle(token: string, id: string) {
  const response = await backendRequest<unknown>(articlePath(id), {
    bearerToken: token,
  });

  return verify(detailSchema, response);
}

export async function updateArticle(token: string, id: string, input: unknown) {
  const body = updateSchema.parse(input);

  if (Object.keys(body).length < 2) {
    throw new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "No changes supplied.",
    });
  }

  const response = await backendRequest<unknown>(articlePath(id), {
    method: "PATCH",
    bearerToken: token,
    json: body,
  });

  return verify(detailSchema, response);
}
