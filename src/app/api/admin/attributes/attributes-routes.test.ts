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
  "@/features/attributes/server/attribute-service",
  () => ({
    createAttributeOnBackend: vi.fn(),
    updateAttributeOnBackend: vi.fn(),
  }),
);

import { readAdminSessionToken } from "@/server/session/admin-session";

import {
  createAttributeOnBackend,
  updateAttributeOnBackend,
} from "@/features/attributes/server/attribute-service";

import { POST } from "./route";

import { PUT } from "./[id]/route";

const ORIGIN = "http://localhost:3001";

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

function makeRequest(
  path: string,
  method: string,
  body: unknown,
): Request {
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: {
      Origin: ORIGIN,
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: JSON.stringify(body),
  });
}

describe("attributes BFF routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.stubEnv("ADMIN_APP_ORIGIN", ORIGIN);

    vi.mocked(readAdminSessionToken).mockResolvedValue(
      TOKEN,
    );
  });

  it("creates an attribute with all required fields", async () => {
    const attribute = {
      id: ATTRIBUTE_ID,
      ...input,
    };

    vi.mocked(
      createAttributeOnBackend,
    ).mockResolvedValueOnce(attribute);

    const response = await POST(
      makeRequest(
        "/api/admin/attributes",
        "POST",
        input,
      ),
    );

    expect(response.status).toBe(201);

    expect(await response.json()).toEqual(
      attribute,
    );

    expect(
      createAttributeOnBackend,
    ).toHaveBeenCalledWith(
      TOKEN,
      input,
    );
  });

  it("rejects a missing admin session", async () => {
    vi.mocked(
      readAdminSessionToken,
    ).mockResolvedValueOnce(null);

    const response = await POST(
      makeRequest(
        "/api/admin/attributes",
        "POST",
        input,
      ),
    );

    expect(response.status).toBe(401);

    expect(
      createAttributeOnBackend,
    ).not.toHaveBeenCalled();
  });

  it("rejects a variant multiselect attribute", async () => {
    const response = await POST(
      makeRequest(
        "/api/admin/attributes",
        "POST",
        {
          ...input,
          kind: "multiselect",
          is_variant: true,
        },
      ),
    );

    expect(response.status).toBe(400);

    expect(
      createAttributeOnBackend,
    ).not.toHaveBeenCalled();
  });

  it("rejects duplicate attribute choices", async () => {
    const response = await POST(
      makeRequest(
        "/api/admin/attributes",
        "POST",
        {
          ...input,
          choices: ["خشک", " خشک "],
        },
      ),
    );

    expect(response.status).toBe(400);

    expect(
      createAttributeOnBackend,
    ).not.toHaveBeenCalled();
  });

  it("updates an attribute using the full payload", async () => {
    const updatedInput = {
      ...input,
      active: false,
    };

    const attribute = {
      id: ATTRIBUTE_ID,
      ...updatedInput,
    };

    vi.mocked(
      updateAttributeOnBackend,
    ).mockResolvedValueOnce(attribute);

    const response = await PUT(
      makeRequest(
        `/api/admin/attributes/${ATTRIBUTE_ID}`,
        "PUT",
        updatedInput,
      ),
      {
        params: Promise.resolve({
          id: ATTRIBUTE_ID,
        }),
      },
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual(
      attribute,
    );

    expect(
      updateAttributeOnBackend,
    ).toHaveBeenCalledWith(
      TOKEN,
      ATTRIBUTE_ID,
      updatedInput,
    );
  });

  it("rejects an invalid attribute ID", async () => {
    const response = await PUT(
      makeRequest(
        "/api/admin/attributes/invalid",
        "PUT",
        input,
      ),
      {
        params: Promise.resolve({
          id: "invalid",
        }),
      },
    );

    expect(response.status).toBe(400);

    expect(
      updateAttributeOnBackend,
    ).not.toHaveBeenCalled();
  });
});