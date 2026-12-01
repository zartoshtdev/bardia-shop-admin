import "server-only";

import { jobId } from "./contracts";
import { ApiError } from "@/shared/lib/api/api-error";
import { readAdminSessionToken } from "@/server/session/admin-session";
import { assertSameOrigin } from "@/server/security/assert-same-origin";
import { readJsonBody } from "@/server/api/read-json-body";

import { jsonNoStore, routeErrorResponse } from "@/server/api/route-error";

import { createJob, jobAction, listEvents, listJobs, readJob, retryEvent } from "./service";

export type JobContext = {
  params: Promise<{ id: string }>;
};

function readQuery(request: Request): Record<string, string> {
  const search = new URL(request.url).searchParams;

  for (const key of search.keys()) {
    if (search.getAll(key).length !== 1) {
      throw new ApiError({
        status: 400,
        code: "VALIDATION_ERROR",
      });
    }
  }

  return Object.fromEntries(search);
}

async function requireToken(): Promise<string | null> {
  return readAdminSessionToken();
}

export async function getJobs(request: Request) {
  try {
    const token = await requireToken();

    if (!token) {
      return jsonNoStore({ code: "UNAUTHORIZED" }, 401);
    }

    return jsonNoStore(await listJobs(token, readQuery(request)));
  } catch (error) {
    return routeErrorResponse(error);
  }
}

export async function postJob(request: Request) {
  try {
    assertSameOrigin(request);

    const token = await requireToken();

    if (!token) {
      return jsonNoStore({ code: "UNAUTHORIZED" }, 401);
    }

    const key = jobId.parse(request.headers.get("idempotency-key"));

    const body = await readJsonBody(request, 20_480);

    return jsonNoStore(await createJob(token, body, key), 202);
  } catch (error) {
    return routeErrorResponse(error);
  }
}

export async function getJob(_request: Request, ctx: JobContext) {
  try {
    const token = await requireToken();

    if (!token) {
      return jsonNoStore({ code: "UNAUTHORIZED" }, 401);
    }

    return jsonNoStore(await readJob(token, (await ctx.params).id));
  } catch (error) {
    return routeErrorResponse(error);
  }
}

export async function postJobAction(request: Request, ctx: JobContext, action: "cancel" | "retry") {
  try {
    assertSameOrigin(request);

    const token = await requireToken();

    if (!token) {
      return jsonNoStore({ code: "UNAUTHORIZED" }, 401);
    }

    const body = await readJsonBody(request);

    return jsonNoStore(
      await jobAction(token, (await ctx.params).id, action, body),
      action === "retry" ? 202 : 200,
    );
  } catch (error) {
    return routeErrorResponse(error);
  }
}

export async function getEvents(request: Request) {
  try {
    const token = await requireToken();

    if (!token) {
      return jsonNoStore({ code: "UNAUTHORIZED" }, 401);
    }

    return jsonNoStore(await listEvents(token, readQuery(request)));
  } catch (error) {
    return routeErrorResponse(error);
  }
}

export async function postEventRetry(request: Request, ctx: JobContext) {
  try {
    assertSameOrigin(request);

    const token = await requireToken();

    if (!token) {
      return jsonNoStore({ code: "UNAUTHORIZED" }, 401);
    }

    return jsonNoStore(await retryEvent(token, (await ctx.params).id, await readJsonBody(request)));
  } catch (error) {
    return routeErrorResponse(error);
  }
}
