import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookies } from "next/headers";
import { ApiError } from "@/shared/lib/api/api-error";
import type { PublicationState } from "../publication-schema";
import {
  publicationActionHandler,
  publicationPreviewHandler,
  type PublicationContext,
} from "../publication-handlers";

import {
  publicationMutate,
  publicationValidate,
  publicationDelete,
  publicationPreview,
} from "../publication-service";

import { revisionsRestore, type RevisionItemContext } from "../revision-handlers";
import { restoreArticleRevision } from "../revision-service";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("../publication-service", () => ({
  publicationMutate: vi.fn(),
  publicationValidate: vi.fn(),
  publicationDelete: vi.fn(),
  publicationPreview: vi.fn(),
}));
vi.mock("../service", () => ({
  getArticle: vi.fn(),
  listArticles: vi.fn(),
  updateArticle: vi.fn(),
}));
vi.mock("../revision-service", () => ({
  listArticleRevisions: vi.fn(),
  readArticleRevision: vi.fn(),
  restoreArticleRevision: vi.fn(),
}));
const ID = "11111111-1111-4111-8111-111111111111";
const REV = "22222222-2222-4222-8222-222222222222";
const origin = "http://bardia-admin.test";
const ctx: PublicationContext = { params: Promise.resolve({ id: ID }) };
const revCtx: RevisionItemContext = { params: Promise.resolve({ id: ID, revisionId: REV }) };
const opts = { origin, "x-requested-with": "XMLHttpRequest", "content-type": "application/json" };
const post = (body: string, headers: Record<string, string> = opts) =>
  new Request(`${origin}/api/admin/articles/${ID}/publish`, { method: "POST", headers, body });
const state: PublicationState = {
  id: ID,
  status: "draft",
  version: 7,
  published_revision_id: null,
  scheduled_revision_id: null,
  scheduled_at: null,
  published_at: null,
  first_published_at: null,
  schedule_error: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("ADMIN_APP_ORIGIN", origin);
  vi.mocked(cookies).mockResolvedValue({
    get: () => ({ value: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" }),
  } as unknown as Awaited<ReturnType<typeof cookies>>);
  vi.mocked(publicationMutate).mockResolvedValue(state);
  vi.mocked(publicationValidate).mockResolvedValue({ valid: true, errors: [], warnings: [] });
  vi.mocked(publicationDelete).mockResolvedValue({ id: ID, deleted: true, version: 8 });
  vi.mocked(publicationPreview).mockResolvedValue(
    {} as Awaited<ReturnType<typeof publicationPreview>>,
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("B3 real Next.js route behavior with mocked backend/session", () => {
  it("never publishes when the session is absent", async () => {
    vi.mocked(cookies).mockResolvedValueOnce({ get: () => undefined } as unknown as Awaited<
      ReturnType<typeof cookies>
    >);
    const response = await publicationActionHandler(
      post(JSON.stringify({ version: 7, revision_id: REV })),
      ctx,
      "publish",
    );
    expect(response.status).toBe(401);
    expect(publicationMutate).not.toHaveBeenCalled();
  });

  it.each([
    ["foreign origin", { ...opts, origin: "http://malicious.test" }],
    ["missing AJAX proof", { origin, "content-type": "application/json" }],
    [
      "missing origin",
      { "x-requested-with": "XMLHttpRequest", "content-type": "application/json" },
    ],
  ] as const)("rejects %s before reading or mutating", async (_label, headers) => {
    const response = await publicationActionHandler(post("{}", headers), ctx, "publish");
    expect(response.status).toBe(403);
    expect(publicationMutate).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON instead of forwarding it", async () => {
    const response = await publicationActionHandler(post("{invalid"), ctx, "publish");
    expect(response.status).toBe(400);
    expect(publicationMutate).not.toHaveBeenCalled();
  });

  it("rejects wrong content type", async () => {
    const response = await publicationActionHandler(
      post("title=bad", { ...opts, "content-type": "text/plain" }),
      ctx,
      "publish",
    );
    expect(response.status).toBe(415);
    expect(publicationMutate).not.toHaveBeenCalled();
  });

  it("rejects oversized mutation bodies without hitting the backend", async () => {
    const response = await publicationActionHandler(
      post(JSON.stringify({ payload: "x".repeat(10000) })),
      ctx,
      "publish",
    );
    expect(response.status).toBe(413);
    expect(publicationMutate).not.toHaveBeenCalled();
  });

  it("publication BFF returns no-store and never echoes sensitive backend errors", async () => {
    vi.mocked(publicationMutate).mockRejectedValueOnce(
      new ApiError({ status: 503, code: "BACKEND_UNAVAILABLE", message: "private-db-url" }),
    );
    const result = await publicationActionHandler(
      post(JSON.stringify({ version: 7, revision_id: REV })),
      ctx,
      "publish",
    );
    expect(result.status).toBe(503);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(JSON.stringify(await result.json())).not.toContain("private-db-url");
  });

  it("successful publication forwards admin session only from the BFF", async () => {
    const body = { version: 7, revision_id: REV };
    const response = await publicationActionHandler(post(JSON.stringify(body)), ctx, "publish");
    expect(response.status).toBe(200);
    expect(publicationMutate).toHaveBeenCalledWith(
      "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      ID,
      "publish",
      body,
    );
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("the validate operation refuses nonempty bodies", async () => {
    const response = await publicationActionHandler(post('{"force":true}'), ctx, "validate");
    expect(response.status).toBe(400);
    expect(publicationValidate).not.toHaveBeenCalled();
  });

  it("validate returns real server validation, not local optimism", async () => {
    const checked = {
      valid: false,
      errors: [{ code: "BLOCK", field: "draft", message: "incomplete" }],
      warnings: [],
    };
    vi.mocked(publicationValidate).mockResolvedValueOnce(checked);
    const response = await publicationActionHandler(post("{}"), ctx, "validate");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(checked);
  });

  it("preview is noindex and no-store even when unauthenticated", async () => {
    vi.mocked(cookies).mockResolvedValueOnce({ get: () => undefined } as unknown as Awaited<
      ReturnType<typeof cookies>
    >);
    const response = await publicationPreviewHandler(
      new Request(`${origin}/api/admin/articles/${ID}/preview`),
      ctx,
    );
    expect(response.status).toBe(401);
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(publicationPreview).not.toHaveBeenCalled();
  });

  it("authorized preview uses the saved snapshot and noindex headers", async () => {
    const response = await publicationPreviewHandler(
      new Request(`${origin}/api/admin/articles/${ID}/preview`),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(publicationPreview).toHaveBeenCalledWith(
      "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      ID,
    );
  });

  it("blocks revision restore without same-origin proof", async () => {
    const request = new Request(`${origin}/api/admin/articles/${ID}/revisions/${REV}/restore`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    const response = await revisionsRestore(request, revCtx);
    expect(response.status).toBe(403);
    expect(restoreArticleRevision).not.toHaveBeenCalled();
  });

  it("128 simultaneous unauthenticated/foreign-origin mutations are rejected without forwarding", async () => {
    const responses = await Promise.all(
      Array.from({ length: 128 }, () =>
        publicationActionHandler(
          post("{}", { ...opts, origin: "http://malicious.test" }),
          ctx,
          "publish",
        ),
      ),
    );
    expect(responses).toHaveLength(128);
    expect(responses.every((response) => response.status === 403)).toBe(true);
    expect(publicationMutate).not.toHaveBeenCalled();
  });
});
