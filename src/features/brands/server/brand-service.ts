import "server-only";

import { ApiError } from "@/shared/lib/api/api-error";

import { backendRequest } from "@/server/api/backend-client";

import {
  brandDeleteInputSchema,
  brandDeleteResultSchema,
  brandIdSchema,
  brandListSchema,
  brandNameInputSchema,
  brandSchema,
  type Brand,
  type BrandDeleteInput,
  type BrandNameInput,
} from "../schemas/brand-schema";

function parseBackendResponse<T>(
  payload: unknown,
  schema: {
    safeParse: (
      value: unknown,
    ) =>
      | { success: true; data: T }
      | { success: false };
  },
): T {
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "Backend returned an invalid response.",
    });
  }

  return parsed.data;
}

function getBrandPath(id: string): string {
  const validId = brandIdSchema.safeParse(id);

  if (!validId.success) {
    throw new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      field: "id",
      message: "Invalid brand ID.",
    });
  }

  return `/api/admin/brands/${validId.data}`;
}

export async function listBrands(
  bearerToken: string,
): Promise<Brand[]> {
  const response = await backendRequest<unknown>(
    "/api/admin/brands",
    {
      bearerToken,
    },
  );

  return parseBackendResponse(
    response,
    brandListSchema,
  );
}

export async function addBrand(
  bearerToken: string,
  input: BrandNameInput,
): Promise<Brand> {
  const payload = brandNameInputSchema.parse(input);

  const response = await backendRequest<unknown>(
    "/api/admin/brands",
    {
      method: "POST",
      bearerToken,
      json: payload,
    },
  );

  return parseBackendResponse(
    response,
    brandSchema,
  );
}

export async function renameBrand(
  bearerToken: string,
  id: string,
  input: BrandNameInput,
): Promise<Brand> {
  const path = getBrandPath(id);

  const payload = brandNameInputSchema.parse(input);

  const response = await backendRequest<unknown>(
    path,
    {
      method: "PUT",
      bearerToken,
      json: payload,
    },
  );

  return parseBackendResponse(
    response,
    brandSchema,
  );
}

export async function removeBrand(
  bearerToken: string,
  id: string,
  input: BrandDeleteInput,
): Promise<{ deleted: true }> {
  const path = getBrandPath(id);

  const payload = brandDeleteInputSchema.parse(input);

  const response = await backendRequest<unknown>(
    path,
    {
      method: "DELETE",
      bearerToken,
      json: payload,
    },
  );

  return parseBackendResponse(
    response,
    brandDeleteResultSchema,
  );
}