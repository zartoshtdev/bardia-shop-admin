import { browserApi } from "@/shared/lib/api/browser-client";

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

const BASE_PATH = "/api/admin/categories";

export async function getCategories(): Promise<Category[]> {
  const payload = await browserApi<unknown>(BASE_PATH);

  return categoryListSchema.parse(payload);
}

export async function createCategory(
  input: CategoryInput,
): Promise<Category> {
  const body = categoryInputSchema.parse(input);

  const payload = await browserApi<unknown>(
    BASE_PATH,
    {
      method: "POST",
      json: body,
    },
  );

  return categorySchema.parse(payload);
}

export async function updateCategory(
  categoryId: string,
  input: CategoryInput,
): Promise<Category> {
  const id = categoryIdSchema.parse(categoryId);

  const body = categoryInputSchema.parse(input);

  const payload = await browserApi<unknown>(
    `${BASE_PATH}/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      json: body,
    },
  );

  return categorySchema.parse(payload);
}

export async function deleteCategory(
  categoryId: string,
  reason: string,
): Promise<{ deleted: true }> {
  const id = categoryIdSchema.parse(categoryId);

  const body = categoryDeleteInputSchema.parse({
    reason,
  });

  const payload = await browserApi<unknown>(
    `${BASE_PATH}/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      json: body,
    },
  );

  return categoryDeleteResultSchema.parse(payload);
}