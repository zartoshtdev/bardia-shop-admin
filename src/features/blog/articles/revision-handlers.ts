import "server-only";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  listArticleRevisions,
  readArticleRevision,
  restoreArticleRevision,
} from "./revision-service";

export type RevisionListContext = {
  params: Promise<{ id: string }>;
};

export type RevisionItemContext = {
  params: Promise<{ id: string; revisionId: string }>;
};

function reply(value: unknown, status: number) {
  return NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function token() {
  const name = process.env.NODE_ENV === "production" ? "__Host-admin_session" : "admin_session_dev";

  return (await cookies()).get(name)?.value ?? null;
}

function allowed(request: Request) {
  const origin = process.env.ADMIN_APP_ORIGIN;

  return Boolean(
    origin &&
    request.headers.get("origin") === origin &&
    request.headers.get("x-requested-with") === "XMLHttpRequest",
  );
}

function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return reply(
      {
        code: "VALIDATION_ERROR",
        field: error.issues[0]?.path.join("."),
        message: "Invalid request.",
      },
      400,
    );
  }

  if (error instanceof ApiError) {
    const status = error.status ?? 503;

    return reply(
      {
        code: error.code,
        field: error.field,
        message: status >= 500 ? "Service unavailable." : error.message,
      },
      status,
    );
  }

  return reply(
    {
      code: "INTERNAL_ERROR",
      message: "Unexpected error.",
    },
    500,
  );
}

export async function revisionsList(request: Request, context: RevisionListContext) {
  try {
    const bearer = await token();

    if (!bearer) {
      return reply({ code: "UNAUTHORIZED" }, 401);
    }

    const { id } = await context.params;
    const params = new URL(request.url).searchParams;

    for (const key of params.keys()) {
      if (params.getAll(key).length !== 1) {
        return reply({ code: "VALIDATION_ERROR" }, 400);
      }
    }

    return reply(await listArticleRevisions(bearer, id, Object.fromEntries(params)), 200);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function revisionsDetail(_request: Request, context: RevisionItemContext) {
  try {
    const bearer = await token();

    if (!bearer) {
      return reply({ code: "UNAUTHORIZED" }, 401);
    }

    const { id, revisionId } = await context.params;

    return reply(await readArticleRevision(bearer, id, revisionId), 200);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function revisionsRestore(request: Request, context: RevisionItemContext) {
  if (!allowed(request)) {
    return reply({ code: "FORBIDDEN" }, 403);
  }

  try {
    const bearer = await token();

    if (!bearer) {
      return reply({ code: "UNAUTHORIZED" }, 401);
    }

    const type = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();

    if (type !== "application/json") {
      return reply({ code: "INVALID_CONTENT_TYPE" }, 415);
    }

    const length = Number(request.headers.get("content-length") ?? 0);

    if (length > 1024) {
      return reply({ code: "PAYLOAD_TOO_LARGE" }, 413);
    }

    const raw = await request.text();

    if (new TextEncoder().encode(raw).length > 1024) {
      return reply({ code: "PAYLOAD_TOO_LARGE" }, 413);
    }

    let body: unknown;

    try {
      body = JSON.parse(raw) as unknown;
    } catch {
      return reply({ code: "VALIDATION_ERROR" }, 400);
    }

    const { id, revisionId } = await context.params;

    return reply(await restoreArticleRevision(bearer, id, revisionId, body), 200);
  } catch (error) {
    return errorResponse(error);
  }
}
