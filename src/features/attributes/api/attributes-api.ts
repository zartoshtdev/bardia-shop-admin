import { browserApi } from "@/shared/lib/api/browser-client";

import {
  attributeDefinitionSchema,
  attributeIdSchema,
  attributeInputSchema,
  attributeListSchema,
  type AttributeDefinition,
  type AttributeInput,
} from "../schemas/attribute-schema";

const ATTRIBUTE_BASE_PATH = "/api/admin/attributes";

export async function getEffectiveCategoryAttributes(
  categoryId: string,
): Promise<AttributeDefinition[]> {
  const id = attributeIdSchema.parse(categoryId);

  const payload = await browserApi<unknown>(
    `/api/admin/categories/${encodeURIComponent(id)}/attributes`,
  );

  return attributeListSchema.parse(payload);
}

export async function createAttribute(
  input: AttributeInput,
): Promise<AttributeDefinition> {
  const body = attributeInputSchema.parse(input);

  const payload = await browserApi<unknown>(
    ATTRIBUTE_BASE_PATH,
    {
      method: "POST",
      json: body,
    },
  );

  return attributeDefinitionSchema.parse(payload);
}

export async function updateAttribute(
  attributeId: string,
  input: AttributeInput,
): Promise<AttributeDefinition> {
  const id = attributeIdSchema.parse(attributeId);

  const body = attributeInputSchema.parse(input);

  const payload = await browserApi<unknown>(
    `${ATTRIBUTE_BASE_PATH}/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      json: body,
    },
  );

  return attributeDefinitionSchema.parse(payload);
}