import { beforeEach, describe, expect, it, vi } from "vitest";

import { browserApi } from "@/shared/lib/api/browser-client";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  createGeneration,
  fetchJobs,
  fetchEvents,
  updateJob,
  retryDelivery,
  safeJobError,
} from "./client";

vi.mock("@/shared/lib/api/browser-client", () => ({
  browserApi: vi.fn(),
}));

const id = "11111111-1111-4111-8111-111111111111";

const at = "2026-11-03T10:00:00Z";

const input = {
  topic: "پوست",
  goal: "educational" as const,
  tone: "friendly" as const,
  length: "medium" as const,
  keywords: [],
  author_id: id,
  category_id: id,
  selected_products: [],
};

const job = {
  id,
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

  status_url: `/api/admin/article-generation-jobs/${id}`,

  input,
};

beforeEach(() => vi.resetAllMocks());

describe("B2 browser-to-BFF behavior", () => {
  it("preserves request snapshot and idempotency", async () => {
    vi.mocked(browserApi).mockResolvedValueOnce(job);

    await createGeneration(input, id);

    expect(browserApi).toHaveBeenCalledWith("/api/admin/article-generation-jobs", {
      method: "POST",
      json: input,

      headers: {
        "Idempotency-Key": id,
      },

      timeoutMs: 20_000,
    });
  });

  it("rejects invalid keys before network calls", async () => {
    await expect(createGeneration(input, "invalid-key")).rejects.toBeDefined();

    expect(browserApi).not.toHaveBeenCalled();
  });

  it("rejects malformed successful responses", async () => {
    vi.mocked(browserApi).mockResolvedValueOnce({
      id,
      status: "succeeded",
    });

    await expect(createGeneration(input, id)).rejects.toMatchObject({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  });

  it("uses explicit pagination for jobs and events", async () => {
    vi.mocked(browserApi).mockResolvedValueOnce({
      items: [job],
      total: 1,
      page: 1,
      pages: 1,
      limit: 20,
    });

    await fetchJobs({
      page: 1,
      limit: 20,
      sort: "newest",
    });

    expect(browserApi).toHaveBeenCalledWith(
      "/api/admin/article-generation-jobs?page=1&limit=20&sort=newest",
      {
        signal: undefined,
      },
    );

    vi.mocked(browserApi).mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      pages: 0,
      limit: 20,
    });

    await fetchEvents({
      page: 1,
      limit: 20,
      sort: "newest",
    });

    expect(browserApi).toHaveBeenLastCalledWith(
      "/api/admin/article-publication-events?page=1&limit=20&sort=newest",
      {
        signal: undefined,
      },
    );
  });

  it("sends exact cancel and event retry mutations", async () => {
    vi.mocked(browserApi).mockResolvedValueOnce(job);

    await updateJob(id, "cancel");

    expect(browserApi).toHaveBeenCalledWith(`/api/admin/article-generation-jobs/${id}/cancel`, {
      method: "POST",
      json: {},
    });

    vi.mocked(browserApi).mockResolvedValueOnce({
      id,
      state: "pending",
    });

    await retryDelivery(id);

    expect(browserApi).toHaveBeenLastCalledWith(
      `/api/admin/article-publication-events/${id}/retry`,
      {
        method: "POST",
        json: {},
      },
    );
  });

  it("separates network uncertainty from known conflicts", () => {
    expect(
      safeJobError(
        new ApiError({
          status: null,
          code: "TIMEOUT",
        }),
      ),
    ).toContain("نامشخص");

    expect(
      safeJobError(
        new ApiError({
          status: 409,
          code: "IDEMPOTENCY_CONFLICT",
        }),
      ),
    ).toContain("کلید");

    expect(
      safeJobError(
        new ApiError({
          status: 401,
          code: "UNAUTHORIZED",
        }),
      ),
    ).toContain("نشست");
  });
});
