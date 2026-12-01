import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { cookies } from "next/headers";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  addBrand,
  listBrands,
  removeBrand,
  renameBrand,
} from "@/features/brands/server/brand-service";

import {
  GET,
  POST,
} from "./route";

import {
  DELETE,
  PUT,
} from "./[id]/route";

vi.mock("server-only", () => ({}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock(
  "@/features/brands/server/brand-service",
  () => ({
    addBrand: vi.fn(),
    listBrands: vi.fn(),
    removeBrand: vi.fn(),
    renameBrand: vi.fn(),
  }),
);

const mockedCookies = vi.mocked(cookies);

const mockedAddBrand = vi.mocked(addBrand);
const mockedListBrands = vi.mocked(listBrands);
const mockedRemoveBrand = vi.mocked(removeBrand);
const mockedRenameBrand = vi.mocked(renameBrand);

const APP_ORIGIN = "http://localhost:3001";

const ADMIN_TOKEN = "test-admin-session-token";

const BRAND_ID =
  "11111111-1111-4111-8111-111111111111";

const BRAND = {
  id: BRAND_ID,
  name: "برند نمونه",
  created_at: "2026-10-01T08:00:00.000Z",
};

type MutationMethod = "POST" | "PUT" | "DELETE";

function setMockSession(token: string | null) {
  const cookieName =
    process.env.NODE_ENV === "production"
      ? "__Host-admin_session"
      : "admin_session_dev";

  mockedCookies.mockResolvedValue({
    get: (name: string) => {
      if (name !== cookieName || !token) {
        return undefined;
      }

      return {
        name,
        value: token,
      };
    },
  } as unknown as Awaited<ReturnType<typeof cookies>>);
}

function createMutationRequest(
  method: MutationMethod,
  pathname: string,
  body: unknown,
  additionalHeaders: Record<string, string> = {},
): Request {
  return new Request(`${APP_ORIGIN}${pathname}`, {
    method,
    headers: {
      origin: APP_ORIGIN,
      "x-requested-with": "XMLHttpRequest",
      "content-type": "application/json",
      ...additionalHeaders,
    },
    body: JSON.stringify(body),
  });
}

function createMalformedJsonRequest(
  method: MutationMethod,
  pathname: string,
): Request {
  return new Request(`${APP_ORIGIN}${pathname}`, {
    method,
    headers: {
      origin: APP_ORIGIN,
      "x-requested-with": "XMLHttpRequest",
      "content-type": "application/json",
    },
    body: '{"invalid":',
  });
}

function createRouteContext(id: string) {
  return {
    params: Promise.resolve({ id }),
  };
}

describe("admin brand BFF routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.stubEnv("ADMIN_APP_ORIGIN", APP_ORIGIN);

    setMockSession(ADMIN_TOKEN);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("GET /api/admin/brands", () => {
    it("returns the direct backend array without wrapping it", async () => {
      mockedListBrands.mockResolvedValue([BRAND]);

      const response = await GET();

      expect(response.status).toBe(200);

      await expect(response.json()).resolves.toEqual([
        BRAND,
      ]);

      expect(mockedListBrands).toHaveBeenCalledExactlyOnceWith(
        ADMIN_TOKEN,
      );
    });

    it("preserves an empty brand list", async () => {
      mockedListBrands.mockResolvedValue([]);

      const response = await GET();

      expect(response.status).toBe(200);

      await expect(response.json()).resolves.toEqual(
        [],
      );
    });

    it("does not cache the brand response", async () => {
      mockedListBrands.mockResolvedValue([]);

      const response = await GET();

      expect(
        response.headers.get("cache-control"),
      ).toBe("no-store");
    });

    it("rejects requests without an admin session", async () => {
      setMockSession(null);

      const response = await GET();

      expect(response.status).toBe(401);

      expect(
        mockedListBrands,
      ).not.toHaveBeenCalled();
    });

    it("does not treat an invalid backend response as success", async () => {
      mockedListBrands.mockRejectedValue(
        new ApiError({
          status: 502,
          code: "INVALID_RESPONSE",
          message: "Invalid backend response",
        }),
      );

      const response = await GET();

      expect(response.status).toBe(502);

      const body = await response.json();

      expect(body).toMatchObject({
        code: "INVALID_RESPONSE",
      });

      expect(body).not.toHaveProperty("items");
    });
  });

  describe("POST /api/admin/brands", () => {
    it("creates a brand with the trimmed name and returns 201", async () => {
      mockedAddBrand.mockResolvedValue(BRAND);

      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "  برند نمونه  ",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(201);

      await expect(response.json()).resolves.toEqual(
        BRAND,
      );

      expect(
        mockedAddBrand,
      ).toHaveBeenCalledExactlyOnceWith(
        ADMIN_TOKEN,
        {
          name: "برند نمونه",
        },
      );
    });

    it("rejects requests without a session", async () => {
      setMockSession(null);

      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(401);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("rejects cross-origin mutations", async () => {
      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
        },
        {
          origin: "https://attacker.example",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(403);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("rejects an origin with a deceptive matching prefix", async () => {
      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
        },
        {
          origin: `${APP_ORIGIN}.attacker.example`,
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(403);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("requires the X-Requested-With header", async () => {
      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
        },
        {
          "x-requested-with": "",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(403);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("fails closed when the configured origin is missing", async () => {
      vi.stubEnv("ADMIN_APP_ORIGIN", "");

      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(403);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("rejects a non-JSON content type", async () => {
      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
        },
        {
          "content-type": "text/plain",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(415);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("rejects an empty brand name", async () => {
      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "   ",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(400);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("rejects unknown request fields", async () => {
      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
          logo: "unexpected.png",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(400);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("rejects malformed JSON with a client error", async () => {
      const request = createMalformedJsonRequest(
        "POST",
        "/api/admin/brands",
      );

      const response = await POST(request);

      expect(response.status).toBe(400);

      expect(
        mockedAddBrand,
      ).not.toHaveBeenCalled();
    });

    it("preserves duplicate-name conflicts", async () => {
      mockedAddBrand.mockRejectedValue(
        new ApiError({
          status: 409,
          code: "DUPLICATE",
          message: "A value already exists",
        }),
      );

      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند تکراری",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(409);

      await expect(response.json()).resolves.toMatchObject({
        code: "DUPLICATE",
      });
    });

    it("preserves rate-limit errors", async () => {
      mockedAddBrand.mockRejectedValue(
        new ApiError({
          status: 429,
          code: "RATE_LIMIT",
          message: "Try again later",
        }),
      );

      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(429);

      await expect(response.json()).resolves.toMatchObject({
        code: "RATE_LIMIT",
      });
    });

    it("does not expose raw internal backend errors", async () => {
      mockedAddBrand.mockRejectedValue(
        new ApiError({
          status: 500,
          code: "INTERNAL_ERROR",
          message: "Private backend implementation detail",
        }),
      );

      const request = createMutationRequest(
        "POST",
        "/api/admin/brands",
        {
          name: "برند نمونه",
        },
      );

      const response = await POST(request);

      expect(response.status).toBe(500);

      const body = await response.json();

      expect(body.message).not.toContain(
        "Private backend implementation detail",
      );
    });
  });

  describe("PUT /api/admin/brands/:id", () => {
    it("updates the correct brand using its UUID", async () => {
      const updatedBrand = {
        ...BRAND,
        name: "نام جدید",
      };

      mockedRenameBrand.mockResolvedValue(updatedBrand);

      const request = createMutationRequest(
        "PUT",
        `/api/admin/brands/${BRAND_ID}`,
        {
          name: "  نام جدید  ",
        },
      );

      const response = await PUT(
        request,
        createRouteContext(BRAND_ID),
      );

      expect(response.status).toBe(200);

      await expect(response.json()).resolves.toEqual(
        updatedBrand,
      );

      expect(
        mockedRenameBrand,
      ).toHaveBeenCalledExactlyOnceWith(
        ADMIN_TOKEN,
        BRAND_ID,
        {
          name: "نام جدید",
        },
      );
    });

    it("rejects an invalid brand UUID", async () => {
      const request = createMutationRequest(
        "PUT",
        "/api/admin/brands/invalid-id",
        {
          name: "نام جدید",
        },
      );

      const response = await PUT(
        request,
        createRouteContext("invalid-id"),
      );

      expect(response.status).toBe(400);

      expect(
        mockedRenameBrand,
      ).not.toHaveBeenCalled();
    });

    it("preserves the response for a missing brand", async () => {
      mockedRenameBrand.mockRejectedValue(
        new ApiError({
          status: 404,
          code: "NOT_FOUND",
          message: "Not Found",
        }),
      );

      const request = createMutationRequest(
        "PUT",
        `/api/admin/brands/${BRAND_ID}`,
        {
          name: "نام جدید",
        },
      );

      const response = await PUT(
        request,
        createRouteContext(BRAND_ID),
      );

      expect(response.status).toBe(404);
    });
  });

  describe("DELETE /api/admin/brands/:id", () => {
    it("sends a trimmed mandatory deletion reason", async () => {
      mockedRemoveBrand.mockResolvedValue({
        deleted: true,
      });

      const request = createMutationRequest(
        "DELETE",
        `/api/admin/brands/${BRAND_ID}`,
        {
          reason: "  ایجاد اشتباه برند  ",
        },
      );

      const response = await DELETE(
        request,
        createRouteContext(BRAND_ID),
      );

      expect(response.status).toBe(200);

      await expect(response.json()).resolves.toEqual({
        deleted: true,
      });

      expect(
        mockedRemoveBrand,
      ).toHaveBeenCalledExactlyOnceWith(
        ADMIN_TOKEN,
        BRAND_ID,
        {
          reason: "ایجاد اشتباه برند",
        },
      );
    });

    it("rejects deletion without a valid reason", async () => {
      const request = createMutationRequest(
        "DELETE",
        `/api/admin/brands/${BRAND_ID}`,
        {
          reason: "   ",
        },
      );

      const response = await DELETE(
        request,
        createRouteContext(BRAND_ID),
      );

      expect(response.status).toBe(400);

      expect(
        mockedRemoveBrand,
      ).not.toHaveBeenCalled();
    });

    it("rejects deletion with an invalid UUID", async () => {
      const request = createMutationRequest(
        "DELETE",
        "/api/admin/brands/invalid",
        {
          reason: "ایجاد اشتباه",
        },
      );

      const response = await DELETE(
        request,
        createRouteContext("invalid"),
      );

      expect(response.status).toBe(400);

      expect(
        mockedRemoveBrand,
      ).not.toHaveBeenCalled();
    });

    it("preserves the IN_USE conflict without reporting deletion", async () => {
      mockedRemoveBrand.mockRejectedValue(
        new ApiError({
          status: 409,
          code: "IN_USE",
          message: "Record is referenced",
        }),
      );

      const request = createMutationRequest(
        "DELETE",
        `/api/admin/brands/${BRAND_ID}`,
        {
          reason: "حذف برند",
        },
      );

      const response = await DELETE(
        request,
        createRouteContext(BRAND_ID),
      );

      expect(response.status).toBe(409);

      const body = await response.json();

      expect(body).toMatchObject({
        code: "IN_USE",
      });

      expect(body).not.toHaveProperty(
        "deleted",
        true,
      );
    });

    it("rejects malformed JSON with a client error", async () => {
      const request = createMalformedJsonRequest(
        "DELETE",
        `/api/admin/brands/${BRAND_ID}`,
      );

      const response = await DELETE(
        request,
        createRouteContext(BRAND_ID),
      );

      expect(response.status).toBe(400);

      expect(
        mockedRemoveBrand,
      ).not.toHaveBeenCalled();
    });

    it("rejects cross-origin deletion", async () => {
      const request = createMutationRequest(
        "DELETE",
        `/api/admin/brands/${BRAND_ID}`,
        {
          reason: "حذف برند",
        },
        {
          origin: "https://attacker.example",
        },
      );

      const response = await DELETE(
        request,
        createRouteContext(BRAND_ID),
      );

      expect(response.status).toBe(403);

      expect(
        mockedRemoveBrand,
      ).not.toHaveBeenCalled();
    });
  });
});