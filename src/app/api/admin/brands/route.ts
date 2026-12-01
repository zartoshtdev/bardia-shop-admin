import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ZodError } from "zod";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  addBrand,
  listBrands,
} from "@/features/brands/server/brand-service";

import {
  brandNameInputSchema,
} from "@/features/brands/schemas/brand-schema";

function jsonResponse(
  payload: unknown,
  status: number,
) {
  return NextResponse.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function getAdminToken(): Promise<string | null> {
  const cookieStore = await cookies();

  const cookieName =
    process.env.NODE_ENV === "production"
      ? "__Host-admin_session"
      : "admin_session_dev";

  return cookieStore.get(cookieName)?.value ?? null;
}

function isValidMutationRequest(
  request: Request,
): boolean {
  const expectedOrigin =
    process.env.ADMIN_APP_ORIGIN;

  if (!expectedOrigin) return false;

  return (
    request.headers.get("origin") === expectedOrigin &&
    request.headers.get("x-requested-with") ===
      "XMLHttpRequest"
  );
}

function respondToError(error: unknown) {
  if (error instanceof ZodError) {
    return jsonResponse(
      {
        code: "VALIDATION_ERROR",
        message: "اطلاعات ارسالی معتبر نیست.",
      },
      400,
    );
  }

  if (error instanceof ApiError) {
    const status = error.status ?? 503;

    return jsonResponse(
      {
        code: error.code,
        message:
          status >= 500
            ? "سرویس فروشگاه در حال حاضر در دسترس نیست."
            : error.message,
        field: error.field,
      },
      status,
    );
  }

  return jsonResponse(
    {
      code: "INTERNAL_ERROR",
      message: "خطایی در پردازش درخواست رخ داد.",
    },
    500,
  );
}

export async function GET() {
  const token = await getAdminToken();

  if (!token) {
    return jsonResponse(
      { message: "Unauthorized" },
      401,
    );
  }

  try {
    const brands = await listBrands(token);

    return jsonResponse(brands, 200);
  } catch (error) {
    return respondToError(error);
  }
}

export async function POST(request: Request) {
  if (!isValidMutationRequest(request)) {
    return jsonResponse(
      {
        code: "FORBIDDEN",
        message: "درخواست مجاز نیست.",
      },
      403,
    );
  }

  const token = await getAdminToken();

  if (!token) {
    return jsonResponse(
      { message: "Unauthorized" },
      401,
    );
  }

  try {
    if (
      !request.headers
        .get("content-type")
        ?.toLowerCase()
        .startsWith("application/json")
    ) {
      return jsonResponse(
        {
          code: "INVALID_CONTENT_TYPE",
          message: "بدنه درخواست باید JSON باشد.",
        },
        415,
      );
    }

    let body: unknown;

try {

  body = await request.json();
} catch {
  return jsonResponse(
    {
      code: "VALIDATION_ERROR",
    message: "اطلاعات ارسال‌شده نامعتبر است. لطفاً دوباره تلاش کنید.",
    },
    400,
  );
}

    const input =
      brandNameInputSchema.parse(body);

    const brand = await addBrand(token, input);

    return jsonResponse(brand, 201);
  } catch (error) {
    return respondToError(error);
  }
}