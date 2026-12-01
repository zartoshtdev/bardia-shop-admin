import { z } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";
import { browserApi } from "@/shared/lib/api/browser-client";

import {
  ordersFilterSchema,
  ordersPageSchema,
  orderDetailSchema,
  shipOrderInputSchema,
  orderReasonInputSchema,
  orderMutationResponseSchema,
  reallocateResponseSchema,
  type OrdersFilter,
  type OrdersPage,
  type OrderDetail,
  type ShipOrderInput,
  type OrderReasonInput,
} from "../schemas/orders-schema";

function validate<T extends z.ZodType>(
  response: unknown,
  schema: T,
): z.output<T> {
  const result = schema.safeParse(response);

  if (!result.success) {
    throw new ApiError({
      status: null,
      code: "INVALID_RESPONSE",
      message: "ساختار پاسخ سفارش‌ها معتبر نیست.",
    });
  }

  return result.data;
}

export function buildOrdersUrl(filters: OrdersFilter): string {
  const valid = ordersFilterSchema.parse(filters);

  const params = new URLSearchParams({
    page: String(valid.page),
    limit: String(valid.limit),
    sort: valid.sort,
  });

  if (valid.status) params.set("status", valid.status);
  if (valid.q) params.set("q", valid.q);
  if (valid.created_from) {
    params.set("created_from", valid.created_from);
  }
  if (valid.created_to) {
    params.set("created_to", valid.created_to);
  }

  return `/api/admin/orders?${params.toString()}`;
}

export async function getOrders(
  filters: OrdersFilter,
  signal?: AbortSignal,
): Promise<OrdersPage> {
  const response = await browserApi<unknown>(
    buildOrdersUrl(filters),
    { method: "GET", signal },
  );

  return validate(response, ordersPageSchema);
}

export async function getOrderDetails(
  id: string,
  signal?: AbortSignal,
): Promise<OrderDetail> {
  const validId = z.uuid().parse(id);

  const response = await browserApi<unknown>(
    `/api/admin/orders/${validId}`,
    { method: "GET", signal },
  );

  return validate(response, orderDetailSchema);
}

async function postOrderAction<T extends z.ZodType>(
  id: string,
  action: "ship" | "cancel" | "reallocate",
  input: unknown,
  responseSchema: T,
): Promise<z.output<T>> {
  const validId = z.uuid().parse(id);

  const response = await browserApi<unknown>(
    `/api/admin/orders/${validId}/${action}`,
    {
      method: "POST",
      json: input,
    },
  );

  return validate(response, responseSchema);
}

export async function shipOrder(
  id: string,
  input: ShipOrderInput,
) {
  const payload = shipOrderInputSchema.parse(input);

  const result = await postOrderAction(
    id,
    "ship",
    payload,
    orderMutationResponseSchema,
  );

  if (result.status !== "shipped") {
    throw new ApiError({
      status: null,
      code: "INVALID_RESPONSE",
      message: "وضعیت پاسخ ارسال سفارش معتبر نیست.",
    });
  }

  return result;
}

export async function cancelOrder(
  id: string,
  input: OrderReasonInput,
) {
  const payload = orderReasonInputSchema.parse(input);

  const result = await postOrderAction(
    id,
    "cancel",
    payload,
    orderMutationResponseSchema,
  );

  if (result.status !== "cancelled") {
    throw new ApiError({
      status: null,
      code: "INVALID_RESPONSE",
      message: "وضعیت پاسخ لغو سفارش معتبر نیست.",
    });
  }

  return result;
}

export async function reallocateOrder(
  id: string,
  input: OrderReasonInput,
) {
  const payload = orderReasonInputSchema.parse(input);

  return postOrderAction(
    id,
    "reallocate",
    payload,
    reallocateResponseSchema,
  );
}