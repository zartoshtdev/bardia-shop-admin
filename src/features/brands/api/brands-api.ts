import { ApiError } from "@/shared/lib/api/api-error";
import { browserApi } from "@/shared/lib/api/browser-client";

import {
  brandDeleteResultSchema,
  brandListSchema,
  brandSchema,
  type Brand,
  type BrandDeleteInput,
  type BrandNameInput,
} from "../schemas/brand-schema";

function validateResponse<T>(
  payload: unknown,
  schema: {
    safeParse: (
      value: unknown,
    ) =>
      | { success: true; data: T }
      | { success: false };
  },
): T {
  const result = schema.safeParse(payload);

  if (!result.success) {
    throw new ApiError({
      status: null,
      code: "INVALID_RESPONSE",
      message: "ساختار پاسخ سرور معتبر نیست.",
    });
  }

  return result.data;
}

export async function getBrands(): Promise<Brand[]> {
  const response = await browserApi<unknown>(
    "/api/admin/brands",
  );

  return validateResponse(response, brandListSchema);
}

export async function createBrand(
  input: BrandNameInput,
): Promise<Brand> {
  const response = await browserApi<unknown>(
    "/api/admin/brands",
    {
      method: "POST",
      json: input,
    },
  );

  return validateResponse(response, brandSchema);
}

export async function updateBrand(
  id: string,
  input: BrandNameInput,
): Promise<Brand> {
  const response = await browserApi<unknown>(
    `/api/admin/brands/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      json: input,
    },
  );

  return validateResponse(response, brandSchema);
}

export async function deleteBrand(
  id: string,
  input: BrandDeleteInput,
): Promise<{ deleted: true }> {
  const response = await browserApi<unknown>(
    `/api/admin/brands/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      json: input,
    },
  );

  return validateResponse(
    response,
    brandDeleteResultSchema,
  );
}