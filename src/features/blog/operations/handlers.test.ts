import { beforeEach, describe, expect, it, vi } from "vitest";

import { createJob, listJobs, retryEvent } from "./service";

import { readAdminSessionToken } from "@/server/session/admin-session";

import { getJobs, postEventRetry, postJob, type JobContext } from "./handlers";

vi.mock("server-only", () => ({}));

vi.mock("@/server/session/admin-session", () => ({
  readAdminSessionToken: vi.fn(),
}));

vi.mock("./service", () => ({
  createJob: vi.fn(),
  listJobs: vi.fn(),
  readJob: vi.fn(),
  jobAction: vi.fn(),
  listEvents: vi.fn(),
  retryEvent: vi.fn(),
}));

const KEY = "11111111-1111-4111-8111-111111111111";

const body = {
  topic: "کرم",
  goal: "educational",
  tone: "friendly",
  length: "medium",
  keywords: [],
  author_id: KEY,
  category_id: KEY,
  selected_products: [],
};

function mutation(path: string, idempotencyKey = KEY, origin = "http://localhost:3001") {
  return new Request(`http://localhost:3001${path}`, {
    method: "POST",

    headers: {
      Origin: origin,

      "X-Requested-With": "XMLHttpRequest",

      "Content-Type": "application/json",

      "Idempotency-Key": idempotencyKey,
    },

    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();

  vi.stubEnv("ADMIN_APP_ORIGIN", "http://localhost:3001");

  vi.mocked(readAdminSessionToken).mockResolvedValue("test-session");
});

describe("AI BFF security", () => {
  it("blocks requests without an admin session", async () => {
    vi.mocked(readAdminSessionToken).mockResolvedValueOnce(null);

    expect(
      (await getJobs(new Request("http://localhost:3001/api/admin/article-generation-jobs")))
        .status,
    ).toBe(401);

    expect(listJobs).not.toHaveBeenCalled();
  });

  it("rejects foreign origins before enqueuing jobs", async () => {
    expect(
      (await postJob(mutation("/api/admin/article-generation-jobs", KEY, "http://evil.example")))
        .status,
    ).toBe(403);

    expect(createJob).not.toHaveBeenCalled();
  });

  it("requires a valid idempotency key", async () => {
    expect((await postJob(mutation("/api/admin/article-generation-jobs", "bad-key"))).status).toBe(
      400,
    );

    expect(createJob).not.toHaveBeenCalled();
  });

  it("forwards the exact key and body once", async () => {
    vi.mocked(createJob).mockResolvedValueOnce({
      id: KEY,
    } as Awaited<ReturnType<typeof createJob>>);

    const response = await postJob(mutation("/api/admin/article-generation-jobs"));

    expect(response.status).toBe(202);

    expect(createJob).toHaveBeenCalledWith("test-session", body, KEY);

    expect(createJob).toHaveBeenCalledTimes(1);
  });

  it("rejects repeated query parameters", async () => {
    const response = await getJobs(
      new Request("http://localhost:3001/api/admin/article-generation-jobs?page=1&page=2"),
    );

    expect(response.status).toBe(400);
  });

  it("does not retry delivery events without CSRF proof", async () => {
    const ctx: JobContext = {
      params: Promise.resolve({
        id: KEY,
      }),
    };

    const response = await postEventRetry(
      new Request("http://localhost:3001/api/admin/article-publication-events/x/retry", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: "{}",
      }),
      ctx,
    );

    expect(response.status).toBe(403);

    expect(retryEvent).not.toHaveBeenCalled();
  });
});
