import "server-only";

import { z } from "zod";

import { backendRequest } from "@/server/api/backend-client";
import { ApiError } from "@/shared/lib/api/api-error";

import {
  attributeDefinitionSchema,
  attributeIdSchema,
  attributeInputSchema,
  attributeListSchema,
  type AttributeDefinition,
  type AttributeInput,
} from "../schemas/attribute-schema";

function parseBackendResponse<T>(
  payload: unknown,
  schema: z.ZodType<T>,
): T {
  const result = schema.safeParse(payload);

  if (!result.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_BACKEND_RESPONSE",
      message: "ساختار پاسخ ویژگی‌ها معتبر نیست.",
    });
  }

  return result.data;
}

export async function listEffectiveAttributesFromBackend(
  bearerToken: string,
  categoryId: string,
): Promise<AttributeDefinition[]> {
  const id = z.uuid().parse(categoryId);

  const payload = await backendRequest<unknown>(
    `/api/admin/categories/${encodeURIComponent(id)}/attributes`,
    {
      bearerToken,
    },
  );

  return parseBackendResponse(
    payload,
    attributeListSchema,
  );
}

export async function createAttributeOnBackend(
  bearerToken: string,
  input: AttributeInput,
): Promise<AttributeDefinition> {
  const body = attributeInputSchema.parse(input);

  const payload = await backendRequest<unknown>(
    "/api/admin/attributes",
    {
      method: "POST",
      bearerToken,
      json: body,
    },
  );

  return parseBackendResponse(
    payload,
    attributeDefinitionSchema,
  );
}

export async function updateAttributeOnBackend(
  bearerToken: string,
  attributeId: string,
  input: AttributeInput,
): Promise<AttributeDefinition> {
  const id = attributeIdSchema.parse(attributeId);

  const body = attributeInputSchema.parse(input);

  const payload = await backendRequest<unknown>(
    `/api/admin/attributes/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      bearerToken,
      json: body,
    },
  );

  return parseBackendResponse(
    payload,
    attributeDefinitionSchema,
  );
}