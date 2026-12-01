import "server-only";

import { z } from "zod";
import { ApiError } from "@/shared/lib/api/api-error";
import { backendRequest } from "@/server/api/backend-client";

import {
  deliveryPage,
  deliveryRetry,
  emptyActionBody,
  generationRequest,
  jobDetail,
  jobId,
  jobPage,
  operationsQuery,
  type OperationQuery,
} from "./contracts";

const jobs = "/api/admin/article-generation-jobs";
const events = "/api/admin/article-publication-events";

function verify<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  }

  return result.data;
}

function queryString(query: OperationQuery) {
  return new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit),
    sort: query.sort,
  }).toString();
}

export async function listJobs(token: string, input: unknown) {
  const query = operationsQuery.parse(input);

  return verify(
    jobPage,
    await backendRequest<unknown>(`${jobs}?${queryString(query)}`, { bearerToken: token }),
  );
}

export async function createJob(token: string, raw: unknown, key: string) {
  const body = generationRequest.parse(raw);

  return verify(
    jobDetail,
    await backendRequest<unknown>(jobs, {
      method: "POST",
      json: body,
      bearerToken: token,
      idempotencyKey: jobId.parse(key),
    }),
  );
}

export async function readJob(token: string, id: string) {
  return verify(
    jobDetail,
    await backendRequest<unknown>(`${jobs}/${jobId.parse(id)}`, { bearerToken: token }),
  );
}

export async function jobAction(
  token: string,
  id: string,
  action: "cancel" | "retry",
  raw: unknown,
) {
  emptyActionBody.parse(raw);

  return verify(
    jobDetail,
    await backendRequest<unknown>(`${jobs}/${jobId.parse(id)}/${action}`, {
      method: "POST",
      json: {},
      bearerToken: token,
    }),
  );
}

export async function listEvents(token: string, raw: unknown) {
  const query = operationsQuery.parse(raw);

  return verify(
    deliveryPage,
    await backendRequest<unknown>(`${events}?${queryString(query)}`, { bearerToken: token }),
  );
}

export async function retryEvent(token: string, id: string, raw: unknown) {
  emptyActionBody.parse(raw);

  return verify(
    deliveryRetry,
    await backendRequest<unknown>(`${events}/${jobId.parse(id)}/retry`, {
      method: "POST",
      json: {},
      bearerToken: token,
    }),
  );
}
