import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import { createAttributeOnBackend } from "@/features/attributes/server/attribute-service";

import { attributeInputSchema } from "@/features/attributes/schemas/attribute-schema";

export async function POST(request: Request) {
  try {
    assertAdminMutationRequest(request);

    const bearerToken = await requireAdminToken();

    const input = await readValidatedAdminBody(
      request,
      attributeInputSchema,
    );

    const attribute = await createAttributeOnBackend(
      bearerToken,
      input,
    );

    return adminJson(attribute, 201);
  } catch (error) {
    return adminRouteError(error);
  }
}