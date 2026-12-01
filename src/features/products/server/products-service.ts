import "server-only";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  backendRequest,
} from "@/server/api/backend-client";

import {
  productDetailSchema,
  productListResponseSchema,
  type ProductCreateInput,
  type ProductDetail,
  type ProductListResponse,
} from "../schemas/product-schema";

import {
  productCreateInputSchema,
  productUpdateInputSchema,
  productDeleteResultSchema,
  type ValidatedProductUpdateInput,
  type ProductDeleteResult,
} from "../schemas/product-write-schema";

import {
  buildProductQueryParams,
  type ProductListFilters,
} from "../shared/lib/product-query";

function validateBackendResponse<T>(
  response: unknown,
  schema: {
    safeParse: (
      value: unknown,
    ) =>
      | { success: true; data: T }
      | { success: false };
  },
): T {
  const parsed = schema.safeParse(response);

  if (!parsed.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
      message:
        "ساختار پاسخ بک‌اند معتبر نیست.",
    });
  }

  return parsed.data;
}

export async function listProductsFromBackend(
  bearerToken: string,
  filters: ProductListFilters,
): Promise<ProductListResponse> {
  const query = buildProductQueryParams(filters);

  const response = await backendRequest<unknown>(
    `/api/admin/products?${query.toString()}`,
    {
      method: "GET",
      bearerToken,
    },
  );

  return validateBackendResponse(
    response,
    productListResponseSchema,
  );
}

export async function createProductOnBackend(
  bearerToken: string,
  input: ProductCreateInput,
): Promise<ProductDetail> {
  const payload =
    productCreateInputSchema.parse(input);

  const response = await backendRequest<unknown>(
    "/api/admin/products",
    {
      method: "POST",
      bearerToken,
      json: payload,
    },
  );

  return validateBackendResponse(
    response,
    productDetailSchema,
  );
}

export async function getProductFromBackend(
  bearerToken: string,
  id: string,
): Promise<ProductDetail> {
  const response = await backendRequest<unknown>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "GET",
      bearerToken,
    },
  );

  return validateBackendResponse(
    response,
    productDetailSchema,
  );
}

export async function updateProductOnBackend(
  bearerToken: string,
  id: string,
  input: ValidatedProductUpdateInput,
): Promise<ProductDetail> {
  const payload =
    productUpdateInputSchema.parse(input);

  const response = await backendRequest<unknown>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      bearerToken,
      json: payload,
    },
  );

  return validateBackendResponse(
    response,
    productDetailSchema,
  );
}

export async function deleteProductOnBackend(
  bearerToken: string,
  id: string,
  reason: string,
): Promise<ProductDeleteResult> {
  const response = await backendRequest<unknown>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      bearerToken,
      json: {
        reason: reason.trim(),
      },
    },
  );

  return validateBackendResponse(
    response,
    productDeleteResultSchema,
  );
}