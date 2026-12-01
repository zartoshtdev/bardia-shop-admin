import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/server/api/backend-client", () => ({
  backendRequest: vi.fn(),
}));

import { backendRequest } from "@/server/api/backend-client";

import {
  createCategoryOnBackend,
  deleteCategoryOnBackend,
  listCategoriesFromBackend,
  updateCategoryOnBackend,
} from "./category-service";

const CATEGORY_ID =
  "11111111-1111-4111-8111-111111111111";

const TOKEN = "test-admin-token";

const category = {
  id: CATEGORY_ID,
  parent_id: null,
  name: "مراقبت پوست",
  position: 0,
  created_at: "2026-10-01T10:00:00.000Z",
};

const input = {
  name: "مراقبت پوست",
  parent_id: null,
  position: 0,
};

describe("category service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("receives a direct category array", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce([
      category,
    ]);

    const result = await listCategoriesFromBackend(
      TOKEN,
    );

    expect(result).toEqual([category]);

    expect(backendRequest).toHaveBeenCalledWith(
      "/api/admin/categories",
      {
        bearerToken: TOKEN,
      },
    );
  });

  it("accepts an empty category array", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce(
      [],
    );

    await expect(
      listCategoriesFromBackend(TOKEN),
    ).resolves.toEqual([]);
  });

  it("rejects an unexpected wrapped response", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      data: [category],
    });

    await expect(
      listCategoriesFromBackend(TOKEN),
    ).rejects.toMatchObject({
      status: 502,
      code: "INVALID_BACKEND_RESPONSE",
    });
  });

  it("sends exactly the allowed creation fields", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce(
      category,
    );

    await createCategoryOnBackend(TOKEN, input);

    expect(backendRequest).toHaveBeenCalledWith(
      "/api/admin/categories",
      {
        method: "POST",
        bearerToken: TOKEN,
        json: input,
      },
    );
  });

  it("sends a complete PUT payload", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      ...category,
      position: 20,
    });

    await updateCategoryOnBackend(
      TOKEN,
      CATEGORY_ID,
      {
        ...input,
        position: 20,
      },
    );

    expect(backendRequest).toHaveBeenCalledWith(
      `/api/admin/categories/${CATEGORY_ID}`,
      {
        method: "PUT",
        bearerToken: TOKEN,
        json: {
          name: "مراقبت پوست",
          parent_id: null,
          position: 20,
        },
      },
    );
  });

  it("sends the required deletion reason", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      deleted: true,
    });

    const result = await deleteCategoryOnBackend(
      TOKEN,
      CATEGORY_ID,
      "  ایجاد اشتباه  ",
    );

    expect(result).toEqual({
      deleted: true,
    });

    expect(backendRequest).toHaveBeenCalledWith(
      `/api/admin/categories/${CATEGORY_ID}`,
      {
        method: "DELETE",
        bearerToken: TOKEN,
        json: {
          reason: "ایجاد اشتباه",
        },
      },
    );
  });

  it("does not send a deletion request without a reason", async () => {
    await expect(
      deleteCategoryOnBackend(
        TOKEN,
        CATEGORY_ID,
        "   ",
      ),
    ).rejects.toThrow();

    expect(backendRequest).not.toHaveBeenCalled();
  });

  it("rejects an invalid successful deletion response", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      deleted: false,
    });

    await expect(
      deleteCategoryOnBackend(
        TOKEN,
        CATEGORY_ID,
        "حذف آزمایشی",
      ),
    ).rejects.toMatchObject({
      status: 502,
    });
  });
});