import { z } from "zod";

import {
  getBackendOrigin,
} from "@/server/config/backend-env";

import {
  MEDIA_MAX_FILE_BYTES,
  mediaMimeSchema,
} from "@/features/products/schemas/media-schema";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function errorResponse(
  status: number,
): Response {
  return Response.json(
    {
      message:
        status === 404
          ? "تصویر پیدا نشد."
          : "دریافت تصویر ممکن نیست.",
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  const { id } = await context.params;

  if (!z.uuid().safeParse(id).success) {
    return errorResponse(404);
  }

  try {
    const origin = getBackendOrigin();

    const url = new URL(
      `/api/media/${encodeURIComponent(id)}`,
      origin,
    );

    const upstream = await fetch(url, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });

    if (upstream.status === 404) {
      return errorResponse(404);
    }

    if (!upstream.ok) {
      return errorResponse(502);
    }

    const mime = upstream.headers
      .get("content-type")
      ?.split(";")[0]
      ?.trim()
      .toLowerCase();

    const validMime =
      mediaMimeSchema.safeParse(mime);

    if (!validMime.success) {
      return errorResponse(502);
    }

    const declaredLength = upstream.headers.get(
      "content-length",
    );

    if (
      declaredLength !== null &&
      Number(declaredLength) >
        MEDIA_MAX_FILE_BYTES
    ) {
      return errorResponse(502);
    }

    const bytes =
      await upstream.arrayBuffer();

    if (
      bytes.byteLength === 0 ||
      bytes.byteLength > MEDIA_MAX_FILE_BYTES
    ) {
      return errorResponse(502);
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": validMime.data,
        "Content-Length": String(
          bytes.byteLength,
        ),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return errorResponse(502);
  }
}