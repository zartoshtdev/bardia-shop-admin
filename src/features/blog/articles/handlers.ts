import "server-only";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";

import { getArticle, listArticles, updateArticle } from "./service";

export type ArticleContext = {
  params: Promise<{
    id: string;
  }>;
};

function reply(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function readToken() {
  const name = process.env.NODE_ENV === "production" ? "__Host-admin_session" : "admin_session_dev";

  const jar = await cookies();

  return jar.get(name)?.value ?? null;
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
  const mime = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();

  if (mime !== "application/json") {
    throw new ApiError({
      status: 415,
      code: "INVALID_CONTENT_TYPE",
      message: "JSON required.",
    });
  }

  const length = Number(request.headers.get("content-length") ?? 0);

  if (length > 270336) {
    throw new ApiError({
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "Article payload too large.",
    });
  }

  const raw = await request.text();

  const bytes = new TextEncoder().encode(raw);

  if (bytes.length > 270336) {
    throw new ApiError({
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "Article payload too large.",
    });
  }

  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid JSON.",
    });
  }
}

function failure(error: unknown) {
  if (error instanceof ZodError) {
    return reply(
      {
        code: "VALIDATION_ERROR",
        field: error.issues[0]?.path.join("."),
        message: "Invalid input.",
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

export async function articleList(request: Request) {
  try {
    const token = await readToken();

    if (!token) {
      return reply({ code: "UNAUTHORIZED" }, 401);
    }

    const params = new URL(request.url).searchParams;

    for (const key of params.keys()) {
      if (params.getAll(key).length !== 1) {
        return reply(
          {
            code: "VALIDATION_ERROR",
            message: "Duplicate query parameter.",
          },
          400,
        );
      }
    }

    const result = await listArticles(token, Object.fromEntries(params));

    return reply(result, 200);
  } catch (error) {
    return failure(error);
  }
}

export async function articleDetail(_request: Request, context: ArticleContext) {
  try {
    const token = await readToken();

    if (!token) {
      return reply({ code: "UNAUTHORIZED" }, 401);
    }

    const { id } = await context.params;

    const result = await getArticle(token, id);

    return reply(result, 200);
  } catch (error) {
    return failure(error);
  }
}

export async function articleUpdate(request: Request, context: ArticleContext) {
  if (!mutationAllowed(request)) {
    return reply({ code: "FORBIDDEN" }, 403);
  }

  try {
    const token = await readToken();

    if (!token) {
      return reply({ code: "UNAUTHORIZED" }, 401);
    }

    const { id } = await context.params;

    const body = await readJson(request);

    const result = await updateArticle(token, id, body);

    return reply(result, 200);
  } catch (error) {
    return failure(error);
  }
}
