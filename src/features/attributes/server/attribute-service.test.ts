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
  createAttributeOnBackend,
  listEffectiveAttributesFromBackend,
  updateAttributeOnBackend,
} from "./attribute-service";

const CATEGORY_ID =
  "11111111-1111-4111-8111-111111111111";

const ATTRIBUTE_ID =
  "22222222-2222-4222-8222-222222222222";

const TOKEN = "test-admin-token";

const input = {
  category_id: CATEGORY_ID,
  key: "skin_type",
  label: "نوع پوست",
  kind: "select" as const,
  choices: ["خشک", "چرب"],
  unit: null,
  required: true,
  filterable: true,
  is_variant: false,
  active: true,
  position: 0,
};

const attribute = {
  id: ATTRIBUTE_ID,
  ...input,
};

describe("attribute service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("gets effective attributes from the category endpoint", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce([
      attribute,
    ]);

    const result =
      await listEffectiveAttributesFromBackend(
        TOKEN,
        CATEGORY_ID,
      );

    expect(result).toEqual([attribute]);

    expect(backendRequest).toHaveBeenCalledWith(
      `/api/admin/categories/${CATEGORY_ID}/attributes`,
      {
        bearerToken: TOKEN,
      },
    );
  });

  it("accepts empty effective attributes", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce(
      [],
    );

    await expect(
      listEffectiveAttributesFromBackend(
        TOKEN,
        CATEGORY_ID,
      ),
    ).resolves.toEqual([]);
  });

  it("rejects an invalid upstream attribute", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce([
      {
        ...attribute,
        kind: "unknown",
      },
    ]);

    await expect(
      listEffectiveAttributesFromBackend(
        TOKEN,
        CATEGORY_ID,
      ),
    ).rejects.toMatchObject({
      status: 502,
      code: "INVALID_BACKEND_RESPONSE",
    });
  });

  it("creates an attribute using the exact backend payload", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce(
      attribute,
    );

    const result = await createAttributeOnBackend(
      TOKEN,
      input,
    );

    expect(result).toEqual(attribute);

    expect(backendRequest).toHaveBeenCalledWith(
      "/api/admin/attributes",
      {
        method: "POST",
        bearerToken: TOKEN,
        json: input,
      },
    );
  });

  it("updates an attribute with a complete PUT", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      ...attribute,
      active: false,
    });

    const result = await updateAttributeOnBackend(
      TOKEN,
      ATTRIBUTE_ID,
      {
        ...input,
        active: false,
      },
    );

    expect(result.active).toBe(false);

    expect(backendRequest).toHaveBeenCalledWith(
      `/api/admin/attributes/${ATTRIBUTE_ID}`,
      {
        method: "PUT",
        bearerToken: TOKEN,
        json: {
          ...input,
          active: false,
        },
      },
    );
  });

  it("rejects a multiselect variant before sending", async () => {
    await expect(
      createAttributeOnBackend(TOKEN, {
        ...input,
        kind: "multiselect",
        is_variant: true,
      }),
    ).rejects.toThrow();

    expect(backendRequest).not.toHaveBeenCalled();
  });

  it("does not accept a wrapped attribute response", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      data: attribute,
    });

    await expect(
      createAttributeOnBackend(TOKEN, input),
    ).rejects.toMatchObject({
      status: 502,
    });
  });
});