import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/server/session/admin-session", () => ({
  readAdminSessionToken: vi.fn(),
}));

vi.mock(
  "@/features/categories/server/category-service",
  () => ({
    listCategoriesFromBackend: vi.fn(),
    createCategoryOnBackend: vi.fn(),
    updateCategoryOnBackend: vi.fn(),
    deleteCategoryOnBackend: vi.fn(),
  }),
);

vi.mock(
  "@/features/attributes/server/attribute-service",
  () => ({
    listEffectiveAttributesFromBackend: vi.fn(),
  }),
);

import { readAdminSessionToken } from "@/server/session/admin-session";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  createCategoryOnBackend,
  deleteCategoryOnBackend,
  listCategoriesFromBackend,
  updateCategoryOnBackend,
} from "@/features/categories/server/category-service";

import { listEffectiveAttributesFromBackend } from "@/features/attributes/server/attribute-service";

import {
  GET as getCategories,
  POST as postCategory,
} from "./route";

import {
  PUT as putCategory,
  DELETE as removeCategory,
} from "./[id]/route";

import { GET as getCategoryAttributes } from "./[id]/attributes/route";

const ORIGIN = "http://localhost:3001";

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

const validInput = {
  name: "مراقبت پوست",
  parent_id: null,
  position: 0,
};

function makeRequest(
  path: string,
  method: string,
  body: unknown,
  includeRequestedWith = true,
): Request {
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: {
      Origin: ORIGIN,
      "Content-Type": "application/json",
      ...(includeRequestedWith
        ? { "X-Requested-With": "XMLHttpRequest" }
        : {}),
    },
    body: JSON.stringify(body),
  });
}

function context(id: string) {
  return {
    params: Promise.resolve({
      id,
    }),
  };
}

describe("categories BFF routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.stubEnv("ADMIN_APP_ORIGIN", ORIGIN);

    vi.mocked(readAdminSessionToken).mockResolvedValue(
      TOKEN,
    );
  });

  it("returns the direct list without a data wrapper", async () => {
    vi.mocked(
      listCategoriesFromBackend,
    ).mockResolvedValueOnce([category]);

    const response = await getCategories();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      category,
    ]);

    expect(
      response.headers.get("Cache-Control"),
    ).toBe("no-store");
  });

  it("rejects requests without an admin session", async () => {
    vi.mocked(
      readAdminSessionToken,
    ).mockResolvedValueOnce(null);

    const response = await getCategories();

    expect(response.status).toBe(401);

    expect(
      listCategoriesFromBackend,
    ).not.toHaveBeenCalled();
  });

  it("creates a root category with a real null parent", async () => {
    vi.mocked(
      createCategoryOnBackend,
    ).mockResolvedValueOnce(category);

    const response = await postCategory(
      makeRequest(
        "/api/admin/categories",
        "POST",
        validInput,
      ),
    );

    expect(response.status).toBe(201);

    expect(await response.json()).toEqual(
      category,
    );

    expect(
      createCategoryOnBackend,
    ).toHaveBeenCalledWith(
      TOKEN,
      validInput,
    );
  });

  it("rejects missing CSRF request marker", async () => {
    const response = await postCategory(
      makeRequest(
        "/api/admin/categories",
        "POST",
        validInput,
        false,
      ),
    );

    expect(response.status).toBe(403);

    expect(
      createCategoryOnBackend,
    ).not.toHaveBeenCalled();
  });

  it("rejects unexpected request fields", async () => {
    const response = await postCategory(
      makeRequest(
        "/api/admin/categories",
        "POST",
        {
          ...validInput,
          slug: "skin",
        },
      ),
    );

    expect(response.status).toBe(400);

    expect(
      createCategoryOnBackend,
    ).not.toHaveBeenCalled();
  });

  it("rejects a string position", async () => {
    const response = await postCategory(
      makeRequest(
        "/api/admin/categories",
        "POST",
        {
          ...validInput,
          position: "10",
        },
      ),
    );

    expect(response.status).toBe(400);

    expect(
      createCategoryOnBackend,
    ).not.toHaveBeenCalled();
  });

  it("sends complete category updates", async () => {
    vi.mocked(
      updateCategoryOnBackend,
    ).mockResolvedValueOnce({
      ...category,
      position: 10,
    });

    const update = {
      ...validInput,
      position: 10,
    };

    const response = await putCategory(
      makeRequest(
        `/api/admin/categories/${CATEGORY_ID}`,
        "PUT",
        update,
      ),
      context(CATEGORY_ID),
    );

    expect(response.status).toBe(200);

    expect(
      updateCategoryOnBackend,
    ).toHaveBeenCalledWith(
      TOKEN,
      CATEGORY_ID,
      update,
    );
  });

  it("rejects an invalid category ID", async () => {
    const response = await putCategory(
      makeRequest(
        "/api/admin/categories/invalid",
        "PUT",
        validInput,
      ),
      context("invalid"),
    );

    expect(response.status).toBe(400);

    expect(
      updateCategoryOnBackend,
    ).not.toHaveBeenCalled();
  });

  it("forwards IN_USE conflicts without changing their meaning", async () => {
    vi.mocked(
      deleteCategoryOnBackend,
    ).mockRejectedValueOnce(
      new ApiError({
        status: 409,
        code: "IN_USE",
        message:
          "Record is referenced or related record does not exist",
      }),
    );

    const response = await removeCategory(
      makeRequest(
        `/api/admin/categories/${CATEGORY_ID}`,
        "DELETE",
        {
          reason: "حذف دسته",
        },
      ),
      context(CATEGORY_ID),
    );

    expect(response.status).toBe(409);

    expect(await response.json()).toMatchObject({
      code: "IN_USE",
    });
  });

  it("does not delete without a reason", async () => {
    const response = await removeCategory(
      makeRequest(
        `/api/admin/categories/${CATEGORY_ID}`,
        "DELETE",
        {
          reason: "   ",
        },
      ),
      context(CATEGORY_ID),
    );

    expect(response.status).toBe(400);

    expect(
      deleteCategoryOnBackend,
    ).not.toHaveBeenCalled();
  });

  it("reads effective attributes through the correct endpoint", async () => {
    vi.mocked(
      listEffectiveAttributesFromBackend,
    ).mockResolvedValueOnce([]);

    const response = await getCategoryAttributes(
      new Request(
        `${ORIGIN}/api/admin/categories/${CATEGORY_ID}/attributes`,
      ),
      context(CATEGORY_ID),
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual([]);

    expect(
      listEffectiveAttributesFromBackend,
    ).toHaveBeenCalledWith(
      TOKEN,
      CATEGORY_ID,
    );
  });
});