import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { ApiError } from "@/shared/lib/api/api-error";

import { backendRequest } from "@/server/api/backend-client";

import {
  addBrand,
  listBrands,
  removeBrand,
  renameBrand,
} from "./brand-service";

vi.mock("server-only", () => ({}));

vi.mock("@/server/api/backend-client", () => ({
  backendRequest: vi.fn(),
}));

const mockedBackendRequest =
  vi.mocked(backendRequest);

const token = "test-admin-token";

const brand = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "برند نمونه",
  created_at: "2026-10-01T08:00:00.000Z",
};

describe("brand service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads the direct brand list", async () => {
    mockedBackendRequest.mockResolvedValue([
      brand,
    ]);

    const result = await listBrands(token);

    expect(result).toEqual([brand]);

    expect(
      mockedBackendRequest,
    ).toHaveBeenCalledWith(
      "/api/admin/brands",
      {
        bearerToken: token,
      },
    );
  });

  it("supports an empty brand list", async () => {
    mockedBackendRequest.mockResolvedValue([]);

    await expect(
      listBrands(token),
    ).resolves.toEqual([]);
  });

  it("creates a brand using only its name", async () => {
    mockedBackendRequest.mockResolvedValue(
      brand,
    );

    await addBrand(token, {
      name: "  برند نمونه  ",
    });

    expect(
      mockedBackendRequest,
    ).toHaveBeenCalledWith(
      "/api/admin/brands",
      {
        method: "POST",
        bearerToken: token,
        json: {
          name: "برند نمونه",
        },
      },
    );
  });

  it("updates a brand using PUT", async () => {
    mockedBackendRequest.mockResolvedValue({
      ...brand,
      name: "نام جدید",
    });

    const result = await renameBrand(
      token,
      brand.id,
      {
        name: "نام جدید",
      },
    );

    expect(result.id).toBe(brand.id);

    expect(result.created_at).toBe(
      brand.created_at,
    );

    expect(
      mockedBackendRequest,
    ).toHaveBeenCalledWith(
      `/api/admin/brands/${brand.id}`,
      {
        method: "PUT",
        bearerToken: token,
        json: {
          name: "نام جدید",
        },
      },
    );
  });

  it("rejects an invalid brand ID before contacting the backend", async () => {
    await expect(
      renameBrand(token, "invalid", {
        name: "نام جدید",
      }),
    ).rejects.toBeInstanceOf(ApiError);

    expect(
      mockedBackendRequest,
    ).not.toHaveBeenCalled();
  });

  it("sends the required deletion reason", async () => {
    mockedBackendRequest.mockResolvedValue({
      deleted: true,
    });

    await removeBrand(
      token,
      brand.id,
      {
        reason: "  ثبت اشتباه  ",
      },
    );

    expect(
      mockedBackendRequest,
    ).toHaveBeenCalledWith(
      `/api/admin/brands/${brand.id}`,
      {
        method: "DELETE",
        bearerToken: token,
        json: {
          reason: "ثبت اشتباه",
        },
      },
    );
  });

  it("does not call the backend without a valid deletion reason", async () => {
    await expect(
      removeBrand(token, brand.id, {
        reason: "   ",
      }),
    ).rejects.toThrow();

    expect(
      mockedBackendRequest,
    ).not.toHaveBeenCalled();
  });

  it("preserves the backend IN_USE conflict", async () => {
    mockedBackendRequest.mockRejectedValue(
      new ApiError({
        status: 409,
        code: "IN_USE",
        message: "Record is referenced",
      }),
    );

    await expect(
      removeBrand(token, brand.id, {
        reason: "حذف برند",
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: "IN_USE",
    });
  });

  it("rejects an invalid backend list response", async () => {
    mockedBackendRequest.mockResolvedValue({
      items: [],
      total: 0,
    });

    await expect(
      listBrands(token),
    ).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });
});