import "server-only";

import { NextResponse } from "next/server";
import { z, ZodError } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";
import { readJsonBody } from "@/server/api/read-json-body";
import { assertSameOrigin } from "@/server/security/assert-same-origin";
import { readAdminSessionToken } from "@/server/session/admin-session";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
};

export function adminJson(
  payload: unknown,
  status = 200,
): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

export async function requireAdminToken(): Promise<string> {
  const token = await readAdminSessionToken();

  if (!token) {
    throw new ApiError({
      status: 401,
      code: "UNAUTHORIZED",
      message: "نشست مدیر معتبر نیست. دوباره وارد شوید.",
    });
  }

  return token;
}

export function assertAdminMutationRequest(
  request: Request,
): void {
  assertSameOrigin(request);

  if (
    request.headers.get("x-requested-with") !==
    "XMLHttpRequest"
  ) {
    throw new ApiError({
      status: 403,
      code: "FORBIDDEN",
      message: "درخواست مجاز نیست.",
    });
  }
}

export async function readValidatedAdminBody<
  TSchema extends z.ZodType,
>(
  request: Request,
  schema: TSchema,
): Promise<z.output<TSchema>> {
  const payload = await readJsonBody(request);

  return schema.parse(payload);
}

export function validateAdminResourceId(
  id: string,
): string {
  const parsed = z.uuid().safeParse(id);

  if (!parsed.success) {
    throw new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "شناسه معتبر نیست.",
      field: "id",
    });
  }

  return parsed.data;
}

export function adminRouteError(
  error: unknown,
): NextResponse {
  if (error instanceof ZodError) {
    const issue = error.issues[0];

    const path = issue?.path.map(String).join(".");

    return adminJson(
      {
        code: "VALIDATION_ERROR",
        message:
          issue?.message ?? "اطلاعات درخواست معتبر نیست.",
        field: path ? `body.${path}` : "body",
      },
      400,
    );
  }

  if (error instanceof ApiError) {
    const status =
      typeof error.status === "number" &&
      error.status >= 400 &&
      error.status <= 599
        ? error.status
        : 503;

    return adminJson(
      {
        code: error.code || "REQUEST_FAILED",
        message:
          status >= 500
            ? "در پردازش درخواست مشکلی رخ داده است."
            : error.message,
        ...(status < 500 && error.field
          ? { field: error.field }
          : {}),
      },
      status,
    );
  }

  return adminJson(
    {
      code: "INTERNAL_ERROR",
      message: "خطای غیرمنتظره‌ای رخ داده است.",
    },
    500,
  );
}