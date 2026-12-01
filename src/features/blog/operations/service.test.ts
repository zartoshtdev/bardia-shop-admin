import { beforeEach, describe, expect, it, vi } from "vitest";

import { backendRequest } from "@/server/api/backend-client";

import { createJob, listEvents, listJobs, retryEvent } from "./service";

vi.mock("server-only", () => ({}));

vi.mock("@/server/api/backend-client", () => ({
  backendRequest: vi.fn(),
}));

const ID = "11111111-1111-4111-8111-111111111111";

const at = "2026-11-03T10:00:00Z";

const summary = {
  id: ID,
  status: "queued",
  attempts: 0,
  article_id: null,
  error_code: null,
  source: "ai",
  provider: "cloudflare",
  model: "test",
  created_at: at,
  updated_at: at,
  available_at: at,

  status_url: `/api/admin/article-generation-jobs/${ID}`,
};

const input = {
  topic: "کرم",
  goal: "educational",
  tone: "friendly",
  length: "medium",
  keywords: [],
  author_id: ID,
  category_id: ID,
  selected_products: [],
};

beforeEach(() => vi.resetAllMocks());

describe("backend job and event transport", () => {
  it("forwards an idempotency key only for job creation", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      ...summary,
      input,
    });

    await createJob("token", input, ID);

    expect(backendRequest).toHaveBeenCalledWith("/api/admin/article-generation-jobs", {
      method: "POST",
      json: input,
      bearerToken: "token",
      idempotencyKey: ID,
    });
  });

  it("only supports documented list query parameters", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      items: [summary],
      total: 1,
      page: 1,
      pages: 1,
      limit: 20,
    });

    await listJobs("token", {
      page: "1",
      limit: "20",
      sort: "newest",
    });

    expect(String(vi.mocked(backendRequest).mock.calls[0][0])).toBe(
      "/api/admin/article-generation-jobs?page=1&limit=20&sort=newest",
    );

    expect(backendRequest).toHaveBeenCalledTimes(1);
  });

  it("does not accidentally send article filters to events", async () => {
    await expect(
      listEvents("token", {
        status: "failed",
      }),
    ).rejects.toBeDefined();

    expect(backendRequest).not.toHaveBeenCalled();
  });

  it("posts an empty JSON body to retry a failed event", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      id: ID,
      state: "pending",
    });

    await retryEvent("token", ID, {});

    expect(backendRequest).toHaveBeenCalledWith(
      `/api/admin/article-publication-events/${ID}/retry`,
      {
        method: "POST",
        json: {},
        bearerToken: "token",
      },
    );
  });
});
