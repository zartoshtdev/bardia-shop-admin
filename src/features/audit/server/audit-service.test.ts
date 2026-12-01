import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/server/api/backend-client", () => ({
  backendRequest: vi.fn(),
}));

import { backendRequest } from "@/server/api/backend-client";

import { listAuditHistoryFromBackend } from "./audit-service";

const TOKEN = "test-admin-token";

const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";

const ATTRIBUTE_ID = "22222222-2222-4222-8222-222222222222";

const emptyPage = {
  items: [],
  total: 0,
  page: 1,
  limit: 20,
  pages: 0,
};

describe("audit service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("requests category history with the correct entity", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce(emptyPage);
    await listAuditHistoryFromBackend(TOKEN, {
      entity: "categories",
      entity_id: CATEGORY_ID,
      page: 1,
    });
    expect(backendRequest).toHaveBeenCalledTimes(1);
    const [calledPath, calledOptions] = vi.mocked(backendRequest).mock.calls[0]!;
    const url = new URL(String(calledPath), "https://audit.invalid");
    expect(url.pathname).toBe("/api/admin/audit");
    expect(Array.from(url.searchParams.keys())).toHaveLength(5);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      entity: "categories",
      entity_id: CATEGORY_ID,
      page: "1",
      limit: "20",
      sort: "newest",
    });
    expect(calledOptions).toEqual({ bearerToken: TOKEN });
  });

  it("requests attribute history using the singular entity", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce(emptyPage);
    await listAuditHistoryFromBackend(TOKEN, {
      entity: "attribute",
      entity_id: ATTRIBUTE_ID,
      page: 1,
    });
    expect(backendRequest).toHaveBeenCalledTimes(1);
    const [calledPath, calledOptions] = vi.mocked(backendRequest).mock.calls[0]!;
    const url = new URL(String(calledPath), "https://audit.invalid");
    expect(url.pathname).toBe("/api/admin/audit");
    expect(Array.from(url.searchParams.keys())).toHaveLength(5);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      entity: "attribute",
      entity_id: ATTRIBUTE_ID,
      page: "1",
      limit: "20",
      sort: "newest",
    });
    expect(calledOptions).toEqual({ bearerToken: TOKEN });
  });

  it("preserves the requested page", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      ...emptyPage,
      page: 3,
    });

    const result = await listAuditHistoryFromBackend(TOKEN, {
      entity: "categories",
      entity_id: CATEGORY_ID,
      page: 3,
    });

    expect(result.page).toBe(3);
  });

  it("rejects an invalid successful response", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      data: emptyPage,
    });

    await expect(
      listAuditHistoryFromBackend(TOKEN, {
        entity: "categories",
        entity_id: CATEGORY_ID,
        page: 1,
      }),
    ).rejects.toMatchObject({
      status: 502,
      code: "INVALID_BACKEND_RESPONSE",
    });
  });

  it("does not send a request for an invalid entity", async () => {
    await expect(
      listAuditHistoryFromBackend(TOKEN, {
        entity: "attributes" as "attribute",
        entity_id: ATTRIBUTE_ID,
        page: 1,
      }),
    ).rejects.toThrow();

    expect(backendRequest).not.toHaveBeenCalled();
  });
});
