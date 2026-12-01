import "server-only";

import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";

export function jsonNoStore(
  body: unknown,
  status = 200,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Pragma: "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function routeErrorResponse(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    const issue = error.issues[0];

    const field = issue?.path.length
      ? `body.${issue.path.join(".")}`
      : undefined;

    return jsonNoStore(
      {
        code: "VALIDATION_ERROR",
        message: "Invalid request data.",
        ...(field ? { field } : {}),
      },
      400,
    );
  }

  if (error instanceof ApiError) {
    const status =
      error.status !== null &&
      error.status >= 400 &&
      error.status <= 599
        ? error.status
        : error.code === "TIMEOUT"
          ? 504
          : 503;

    return jsonNoStore(
      {
        code: error.code ?? "REQUEST_ERROR",
        message:
          status >= 500
            ? "Service temporarily unavailable."
            : error.message,
        ...(error.field ? { field: error.field } : {}),
      },
      status,
    );
  }

  return jsonNoStore(
    {
      code: "INTERNAL_ERROR",
      message: "Unexpected server error.",
    },
    500,
  );
}