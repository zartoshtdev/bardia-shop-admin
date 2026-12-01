import { ApiError } from "@/shared/lib/api/api-error";

import {
  browserApi,
} from "@/shared/lib/api/browser-client";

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
  buildProductsApiUrl,
  type ProductListFilters,
} from "../shared/lib/product-query";

function validateResponse<T>(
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
      status: null,
      code: "INVALID_RESPONSE",
      message:
        "ساختار پاسخ سرور معتبر نیست.",
    });
  }

  return parsed.data;
}

export async function getProducts(
  filters: ProductListFilters,
  signal?: AbortSignal,
): Promise<ProductListResponse> {
  const response = await browserApi<unknown>(
    buildProductsApiUrl(filters),
    {
      method: "GET",
      signal,
    },
  );

  return validateResponse(
    response,
    productListResponseSchema,
  );
}

export async function createProduct(
  input: ProductCreateInput,
): Promise<ProductDetail> {
  const payload =
    productCreateInputSchema.parse(input);

  const response = await browserApi<unknown>(
    "/api/admin/products",
    {
      method: "POST",
      json: payload,
    },
  );

  return validateResponse(
    response,
    productDetailSchema,
  );
}

export async function getProduct(
  id: string,
  signal?: AbortSignal,
): Promise<ProductDetail> {
  const response = await browserApi<unknown>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "GET",
      signal,
    },
  );

  return validateResponse(
    response,
    productDetailSchema,
  );
}

export async function updateProduct(
  id: string,
  input: ValidatedProductUpdateInput,
): Promise<ProductDetail> {
  const payload =
    productUpdateInputSchema.parse(input);

  const response = await browserApi<unknown>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      json: payload,
    },
  );

  return validateResponse(
    response,
    productDetailSchema,
  );
}

export async function deleteProduct(
  id: string,
  reason: string,
): Promise<ProductDeleteResult> {
  const response = await browserApi<unknown>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      json: {
        reason: reason.trim(),
      },
    },
  );

  return validateResponse(
    response,
    productDeleteResultSchema,
  );
}