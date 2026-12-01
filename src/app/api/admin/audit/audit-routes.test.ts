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
  "@/features/audit/server/audit-service",
  () => ({
    listAuditHistoryFromBackend: vi.fn(),
  }),
);

import { readAdminSessionToken } from "@/server/session/admin-session";

import { listAuditHistoryFromBackend } from "@/features/audit/server/audit-service";

import { GET } from "./route";

const ORIGIN = "http://localhost:3001";

const TOKEN = "test-admin-token";

const CATEGORY_ID =
  "11111111-1111-4111-8111-111111111111";

const emptyPage = {
  items: [],
  total: 0,
  page: 1,
  limit: 20,
  pages: 0,
};

function makeRequest(
  query: string,
): Request {
  return new Request(
    `${ORIGIN}/api/admin/audit?${query}`,
  );
}

describe("audit BFF route", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(
      readAdminSessionToken,
    ).mockResolvedValue(TOKEN);
  });

  it("returns history without wrapping the response", async () => {
    vi.mocked(
      listAuditHistoryFromBackend,
    ).mockResolvedValueOnce(emptyPage);

    const response = await GET(
      makeRequest(
        `entity=categories&entity_id=${CATEGORY_ID}&page=1`,
      ),
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual(
      emptyPage,
    );

    expect(
      response.headers.get("Cache-Control"),
    ).toBe("no-store");
  });

  it("requires an administrator session", async () => {
    vi.mocked(
      readAdminSessionToken,
    ).mockResolvedValueOnce(null);

    const response = await GET(
      makeRequest(
        `entity=categories&entity_id=${CATEGORY_ID}`,
      ),
    );

    expect(response.status).toBe(401);

    expect(
      listAuditHistoryFromBackend,
    ).not.toHaveBeenCalled();
  });

  it("rejects an unsupported audit entity", async () => {
    const response = await GET(
      makeRequest(
        `entity=attributes&entity_id=${CATEGORY_ID}`,
      ),
    );

    expect(response.status).toBe(400);

    expect(
      listAuditHistoryFromBackend,
    ).not.toHaveBeenCalled();
  });

  it("rejects an invalid entity identifier", async () => {
    const response = await GET(
      makeRequest(
        "entity=categories&entity_id=invalid",
      ),
    );

    expect(response.status).toBe(400);
  });

  it("rejects invalid page values", async () => {
    for (const page of [
      "0",
      "-1",
      "1.5",
      "abc",
    ]) {
      const response = await GET(
        makeRequest(
          `entity=categories&entity_id=${CATEGORY_ID}&page=${page}`,
        ),
      );

      expect(response.status).toBe(400);
    }

    expect(
      listAuditHistoryFromBackend,
    ).not.toHaveBeenCalled();
  });

  it("uses page one when no page is supplied", async () => {
    vi.mocked(
      listAuditHistoryFromBackend,
    ).mockResolvedValueOnce(emptyPage);

    await GET(
      makeRequest(
        `entity=categories&entity_id=${CATEGORY_ID}`,
      ),
    );

    expect(
      listAuditHistoryFromBackend,
    ).toHaveBeenCalledWith(
      TOKEN,
      {
        entity: "categories",
        entity_id: CATEGORY_ID,
        page: 1,
      },
    );
  });
});