import "server-only";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";

import type { EditorialKind } from "../schemas/editorial";

import { createEditorial, listEditorial, patchEditorial } from "./editorial-service";

export type EditorialRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function respond(data: unknown, status: number) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function readToken() {
  const jar = await cookies();

  const cookieName =
    process.env.NODE_ENV === "production" ? "__Host-admin_session" : "admin_session_dev";

  return jar.get(cookieName)?.value ?? null;
}

function mutationAllowed(request: Request) {
  const expected = process.env.ADMIN_APP_ORIGIN;

  return Boolean(
    expected &&
    request.headers.get("origin") === expected &&
    request.headers.get("x-requested-with") === "XMLHttpRequest",
  );
}

async function readJson(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.toLowerCase();

  if (!contentType?.startsWith("application/json")) {
    throw new ApiError({
      status: 415,
      code: "INVALID_CONTENT_TYPE",
      message: "JSON required.",
    });
  }

  try {
    return await request.json();
  } catch {
    throw new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Malformed JSON.",
    });
  }
}

function failure(error: unknown) {
  if (error instanceof ZodError) {
    return respond(
      {
        code: "VALIDATION_ERROR",
        message: "Invalid input.",
        field: error.issues[0]?.path.join("."),
      },
      400,
    );
  }

  if (error instanceof ApiError) {
    const status = error.status ?? 503;

    return respond(
      {
        code: error.code,

        message: status >= 500 ? "Service unavailable." : error.message,

        field: error.field,
      },
      status,
    );
  }

  return respond(
    {
      code: "INTERNAL_ERROR",
      message: "Unexpected error.",
    },
    500,
  );
}

export async function editorialGet(request: Request, kind: EditorialKind) {
  try {
    const token = await readToken();

    if (!token) {
      return respond({ code: "UNAUTHORIZED" }, 401);
    }

    const search = new URL(request.url).searchParams;

    for (const key of search.keys()) {
      if (search.getAll(key).length !== 1) {
        return respond(
          {
            code: "VALIDATION_ERROR",
            message: "Duplicate query parameter.",
          },
          400,
        );
      }
    }

    const page = await listEditorial(token, kind, Object.fromEntries(search));

    return respond(page, 200);
  } catch (error) {
    return failure(error);
  }
}

export async function editorialPost(request: Request, kind: EditorialKind) {
  if (!mutationAllowed(request)) {
    return respond({ code: "FORBIDDEN" }, 403);
  }

  try {
    const token = await readToken();

    if (!token) {
      return respond({ code: "UNAUTHORIZED" }, 401);
    }

    const result = await createEditorial(token, kind, await readJson(request));

    return respond(result, 201);
  } catch (error) {
    return failure(error);
  }
}

export async function editorialPatch(
  request: Request,
  kind: EditorialKind,
  context: EditorialRouteContext,
) {
  if (!mutationAllowed(request)) {
    return respond({ code: "FORBIDDEN" }, 403);
  }

  try {
    const token = await readToken();

    if (!token) {
      return respond({ code: "UNAUTHORIZED" }, 401);
    }

    const { id } = await context.params;

    const result = await patchEditorial(token, kind, id, await readJson(request));

    return respond(result, 200);
  } catch (error) {
    return failure(error);
  }
}
