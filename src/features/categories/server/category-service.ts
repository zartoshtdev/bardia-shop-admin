import "server-only";

import { z } from "zod";

import { backendRequest } from "@/server/api/backend-client";
import { ApiError } from "@/shared/lib/api/api-error";

import {
  categoryDeleteInputSchema,
  categoryDeleteResultSchema,
  categoryIdSchema,
  categoryInputSchema,
  categoryListSchema,
  categorySchema,
  type Category,
  type CategoryInput,
} from "../schemas/category-schema";

function parseBackendResponse<T>(
  payload: unknown,
  schema: z.ZodType<T>,
): T {
  const result = schema.safeParse(payload);

  if (!result.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_BACKEND_RESPONSE",
      message: "ساختار پاسخ بک‌اند معتبر نیست.",
    });
  }

  return result.data;
}

export async function listCategoriesFromBackend(
  bearerToken: string,
): Promise<Category[]> {
  const payload = await backendRequest<unknown>(
    "/api/admin/categories",
    {
      bearerToken,
    },
  );

  return parseBackendResponse(
    payload,
    categoryListSchema,
  );
}

export async function createCategoryOnBackend(
  bearerToken: string,
  input: CategoryInput,
): Promise<Category> {
  const body = categoryInputSchema.parse(input);

  const payload = await backendRequest<unknown>(
    "/api/admin/categories",
    {
      method: "POST",
      bearerToken,
      json: body,
    },
  );

  return parseBackendResponse(
    payload,
    categorySchema,
  );
}

export async function updateCategoryOnBackend(
  bearerToken: string,
  categoryId: string,
  input: CategoryInput,
): Promise<Category> {
  const id = categoryIdSchema.parse(categoryId);

  const body = categoryInputSchema.parse(input);

  const payload = await backendRequest<unknown>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      bearerToken,
      json: body,
    },
  );

  return parseBackendResponse(
    payload,
    categorySchema,
  );
}

export async function deleteCategoryOnBackend(
  bearerToken: string,
  categoryId: string,
  reason: string,
): Promise<{ deleted: true }> {
  const id = categoryIdSchema.parse(categoryId);

  const body = categoryDeleteInputSchema.parse({
    reason,
  });

  const payload = await backendRequest<unknown>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      bearerToken,
      json: body,
    },
  );

  return parseBackendResponse(
    payload,
    categoryDeleteResultSchema,
  );
}