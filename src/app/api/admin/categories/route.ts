import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import {
  createCategoryOnBackend,
  listCategoriesFromBackend,
} from "@/features/categories/server/category-service";

import { categoryInputSchema } from "@/features/categories/schemas/category-schema";

export async function GET() {
  try {
    const bearerToken = await requireAdminToken();

    const categories =
      await listCategoriesFromBackend(bearerToken);

    return adminJson(categories);
  } catch (error) {
    return adminRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertAdminMutationRequest(request);

    const bearerToken = await requireAdminToken();

    const input = await readValidatedAdminBody(
      request,
      categoryInputSchema,
    );

    const category = await createCategoryOnBackend(
      bearerToken,
      input,
    );

    return adminJson(category, 201);
  } catch (error) {
    return adminRouteError(error);
  }
}