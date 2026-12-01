import "server-only";

import { ApiError } from "@/shared/lib/api/api-error";

import { backendRequest } from "@/server/api/backend-client";

import {
  authorCreateSchema,
  authorPageSchema,
  authorPatchSchema,
  authorSchema,
  categoryCreateSchema,
  categoryPageSchema,
  categoryPatchSchema,
  categorySchema,
  editorialQuerySchema,
  type EditorialKind,
} from "../schemas/editorial";

const paths = {
  authors: "/api/admin/article-authors",
  categories: "/api/admin/article-categories",
} as const;

function parseResponse<T>(
  schema: {
    safeParse(value: unknown):
      | {
          success: true;
          data: T;
        }
      | {
          success: false;
        };
  },
  value: unknown,
): T {
  const parsed = schema.safeParse(value);

  if (!parsed.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "Invalid backend response.",
    });
  }

  return parsed.data;
}

export async function listEditorial(token: string, kind: EditorialKind, rawQuery: unknown) {
  const filters = editorialQuerySchema.parse(rawQuery);

  const query = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
    sort: filters.sort,
  });

  if (filters.q) {
    query.set("q", filters.q);
  }

  if (filters.active) {
    query.set("active", filters.active);
  }

  const response = await backendRequest<unknown>(`${paths[kind]}?${query.toString()}`, {
    bearerToken: token,
  });

  return kind === "authors"
    ? parseResponse(authorPageSchema, response)
    : parseResponse(categoryPageSchema, response);
}

export async function createEditorial(token: string, kind: EditorialKind, raw: unknown) {
  const payload =
    kind === "authors" ? authorCreateSchema.parse(raw) : categoryCreateSchema.parse(raw);

  const response = await backendRequest<unknown>(paths[kind], {
    method: "POST",
    bearerToken: token,
    json: payload,
  });

  return kind === "authors"
    ? parseResponse(authorSchema, response)
    : parseResponse(categorySchema, response);
}

export async function patchEditorial(token: string, kind: EditorialKind, id: string, raw: unknown) {
  const validId = authorSchema.shape.id.safeParse(id);

  if (!validId.success) {
    throw new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      field: "id",
      message: "Invalid identifier.",
    });
  }

  const payload =
    kind === "authors" ? authorPatchSchema.parse(raw) : categoryPatchSchema.parse(raw);

  if (Object.keys(payload).length === 1) {
    throw new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "No changes supplied.",
    });
  }

  const response = await backendRequest<unknown>(`${paths[kind]}/${validId.data}`, {
    method: "PATCH",
    bearerToken: token,
    json: payload,
  });

  return kind === "authors"
    ? parseResponse(authorSchema, response)
    : parseResponse(categorySchema, response);
}
