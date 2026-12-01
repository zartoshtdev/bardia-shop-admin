import { ApiError } from "@/shared/lib/api/api-error";

import {
  adminJson,
  adminRouteError,
  requireAdminToken,
  validateAdminResourceId,
} from "@/server/api/admin-resource-route";

import {
  backendRequest,
} from "@/server/api/backend-client";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  request: Request,
  context: Context,
) {
  try {
    const token = await requireAdminToken();

    const { id } = await context.params;

    const productId =
      validateAdminResourceId(id);

    const rawPage =
      new URL(request.url).searchParams.get(
        "page",
      ) ?? "1";

    if (
      !/^[1-9][0-9]{0,5}$/.test(rawPage)
    ) {
      throw new ApiError({
        status: 400,

        code: "VALIDATION_ERROR",

        message:
          "شماره صفحه معتبر نیست.",
      });
    }

    const params = new URLSearchParams({
      entity: "product",

      entity_id: productId,

      page: rawPage,

      limit: "20",

      sort: "newest",
    });

    const response =
      await backendRequest<unknown>(
        `/api/admin/audit?${params.toString()}`,
        {
          method: "GET",

          bearerToken: token,
        },
      );

    return adminJson(response);
  } catch (error) {
    return adminRouteError(error);
  }
}