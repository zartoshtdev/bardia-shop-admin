import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
  validateAdminResourceId,
} from "@/server/api/admin-resource-route";

import { backendRequest } from "@/server/api/backend-client";
import { ApiError } from "@/shared/lib/api/api-error";

import {
  shipOrderInputSchema,
  orderReasonInputSchema,
  orderMutationResponseSchema,
  reallocateResponseSchema,
} from "@/features/orders/schemas/orders-schema";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    id: string;
    action: string;
  }>;
};

export async function POST(
  request: Request,
  context: RouteContext,
) {
  try {
    assertAdminMutationRequest(request);

    const token = await requireAdminToken();
    const { id, action } = await context.params;
    const orderId = validateAdminResourceId(id);

    if (
      action !== "ship" &&
      action !== "cancel" &&
      action !== "reallocate"
    ) {
      return adminJson(
        {
          code: "NOT_FOUND",
          message: "عملیات سفارش وجود ندارد.",
        },
        404,
      );
    }

    const schema =
      action === "ship"
        ? shipOrderInputSchema
        : orderReasonInputSchema;

    const input = await readValidatedAdminBody(
      request,
      schema,
    );

    const response = await backendRequest<unknown>(
      `/api/admin/orders/${orderId}/${action}`,
      {
        method: "POST",
        bearerToken: token,
        json: input,
      },
    );

    const responseSchema =
      action === "reallocate"
        ? reallocateResponseSchema
        : orderMutationResponseSchema;

    const result = responseSchema.safeParse(response);

    if (!result.success) {
      throw new ApiError({
        status: 502,
        code: "INVALID_BACKEND_RESPONSE",
        message: "ساختار پاسخ عملیات سفارش معتبر نیست.",
      });
    }

    if (
      action === "ship" &&
      "status" in result.data &&
      result.data.status !== "shipped"
    ) {
      throw new ApiError({
        status: 502,
        code: "INVALID_BACKEND_RESPONSE",
        message: "وضعیت ارسال سفارش معتبر نیست.",
      });
    }

    if (
      action === "cancel" &&
      "status" in result.data &&
      result.data.status !== "cancelled"
    ) {
      throw new ApiError({
        status: 502,
        code: "INVALID_BACKEND_RESPONSE",
        message: "وضعیت لغو سفارش معتبر نیست.",
      });
    }

    return adminJson(result.data);
  } catch (error) {
    return adminRouteError(error);
  }
}