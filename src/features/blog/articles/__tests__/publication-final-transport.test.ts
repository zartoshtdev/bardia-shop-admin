import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/lib/api/api-error";
import { backendRequest } from "@/server/api/backend-client";
import {
  publicationPreview,
  publicationValidate,
  publicationMutate,
  publicationDelete,
} from "../publication-service";
import { restoreArticleRevision } from "../revision-service";
import { changePublication, PublicationRequestError } from "../publication-client";
import { emptyArticleContent } from "../content";
import type { PublicationState } from "../publication-schema";

vi.mock("server-only", () => ({}));
vi.mock("@/server/api/backend-client", () => ({ backendRequest: vi.fn() }));
const ID = "11111111-1111-4111-8111-111111111111";
const REV = "22222222-2222-4222-8222-222222222222";
const at = "2026-11-03T10:00:00Z";
function state(patch: Partial<PublicationState> = {}): PublicationState {
  return {
    id: ID,
    status: "draft",
    version: 7,
    published_revision_id: null,
    scheduled_revision_id: null,
    scheduled_at: null,
    schedule_error: null,
    published_at: null,
    first_published_at: null,
    ...patch,
  };
}
const preview = {
  article: {
    id: ID,
    version: 7,
    working_revision_id: REV,
    draft: { title: "عنوان", slug: "slug", content: emptyArticleContent() },
  },
  context: {
    author: null,
    category: null,
    products: [],
    media: [],
    validation: { valid: true, errors: [], warnings: [] },
  },
};
const makeResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(backendRequest).mockResolvedValue(state());
});
afterEach(() => vi.unstubAllGlobals());

describe("B3 publication HTTP and backend contract", () => {
  it("sends exact revision/version on publish with admin bearer only on server", async () => {
    await publicationMutate("SESSION", ID, "publish", { version: 7, revision_id: REV });
    expect(backendRequest).toHaveBeenCalledWith(`/api/admin/articles/${ID}/publish`, {
      bearerToken: "SESSION",
      method: "POST",
      json: { version: 7, revision_id: REV },
    });
  });

  it("keeps an offset-aware scheduling timestamp unchanged", async () => {
    await publicationMutate("SESSION", ID, "schedule", {
      version: 7,
      revision_id: REV,
      scheduled_at: at,
    });
    expect(backendRequest).toHaveBeenCalledWith(`/api/admin/articles/${ID}/schedule`, {
      bearerToken: "SESSION",
      method: "POST",
      json: { version: 7, revision_id: REV, scheduled_at: at },
    });
  });

  it.each(["cancel", "unpublish", "archive"] as const)(
    "maps %s to the correct backend action",
    async (action) => {
      await publicationMutate("SESSION", ID, action, { version: 7 });
      const suffix = action === "cancel" ? "schedule/cancel" : action;
      expect(backendRequest).toHaveBeenCalledWith(`/api/admin/articles/${ID}/${suffix}`, {
        bearerToken: "SESSION",
        method: "POST",
        json: { version: 7 },
      });
    },
  );

  it.each([
    ["missing revision", "publish", { version: 7 }],
    ["stale zero version", "publish", { version: 0, revision_id: REV }],
    ["unapproved extra field", "publish", { version: 7, revision_id: REV, force: true }],
    [
      "timezone-free schedule",
      "schedule",
      { version: 7, revision_id: REV, scheduled_at: "2026-11-03 10:00" },
    ],
    ["invalid article ID", "archive", { version: 7 }],
  ] as const)("rejects %s before the backend call", async (label, action, body) => {
    const id = label === "invalid article ID" ? "invalid" : ID;
    await expect(publicationMutate("SESSION", id, action, body)).rejects.toBeDefined();
    expect(backendRequest).not.toHaveBeenCalled();
  });

  it("rejects malformed 200 backend responses instead of claiming publication succeeded", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({ id: ID, status: "published", version: 8 });
    await expect(
      publicationMutate("SESSION", ID, "publish", { version: 7, revision_id: REV }),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_RESPONSE" });
  });

  it("passes a valid backend publication state without inventing timestamps", async () => {
    const published = state({
      status: "published",
      version: 8,
      published_revision_id: REV,
      published_at: at,
      first_published_at: at,
    });
    vi.mocked(backendRequest).mockResolvedValueOnce(published);
    expect(
      await publicationMutate("SESSION", ID, "publish", { version: 7, revision_id: REV }),
    ).toEqual(published);
  });

  it("never overwrites the server's published revision with the working revision", async () => {
    const existing = state({ status: "published", published_revision_id: REV });
    vi.mocked(backendRequest).mockResolvedValueOnce(existing);
    const result = await publicationMutate("SESSION", ID, "unpublish", { version: 7 });
    expect(result.published_revision_id).toBe(REV);
  });

  it("rejects invalid validation response", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({ valid: true, errors: [] });
    await expect(publicationValidate("SESSION", ID)).rejects.toMatchObject({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  });

  it("returns complete validation issues and warnings", async () => {
    const warnings = [{ code: "W", field: "seo", message: "warning" }];
    vi.mocked(backendRequest).mockResolvedValueOnce({ valid: true, errors: [], warnings });
    expect((await publicationValidate("SESSION", ID)).warnings).toEqual(warnings);
    expect(backendRequest).toHaveBeenCalledWith(`/api/admin/articles/${ID}/validate`, {
      bearerToken: "SESSION",
      method: "POST",
      json: {},
    });
  });

  it("accepts preview from saved content, never from unsaved browser fields", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce(preview);
    const response = await publicationPreview("SESSION", ID);
    expect(response.article.draft.content).toEqual(emptyArticleContent());
    expect(backendRequest).toHaveBeenCalledWith(`/api/admin/articles/${ID}/preview`, {
      bearerToken: "SESSION",
    });
  });

  it("sends a soft delete with reason and version but not a hard-delete flag", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({ id: ID, deleted: true, version: 8 });
    expect(
      await publicationDelete("SESSION", ID, { version: 7, reason: "duplicate" }),
    ).toMatchObject({ deleted: true });
    expect(backendRequest).toHaveBeenCalledWith(`/api/admin/articles/${ID}`, {
      bearerToken: "SESSION",
      method: "DELETE",
      json: { version: 7, reason: "duplicate" },
    });
  });

  it("invalid delete reason makes no network call", async () => {
    await expect(
      publicationDelete("SESSION", ID, { version: 7, reason: "   " }),
    ).rejects.toBeDefined();
    expect(backendRequest).not.toHaveBeenCalled();
  });

  it("revision restore creates a new working version using concurrency token", async () => {
    vi.mocked(backendRequest).mockResolvedValueOnce({
      id: ID,
      version: 8,
      working_revision_id: REV,
    });
    expect(await restoreArticleRevision("SESSION", ID, REV, { version: 7 })).toMatchObject({
      version: 8,
    });
    expect(backendRequest).toHaveBeenCalledWith(
      `/api/admin/articles/${ID}/revisions/${REV}/restore`,
      {
        method: "POST",
        bearerToken: "SESSION",
        json: { version: 7 },
      },
    );
  });

  it("revision restore rejects invalid concurrency version before network", async () => {
    await expect(restoreArticleRevision("SESSION", ID, REV, { version: 0 })).rejects.toBeDefined();
    expect(backendRequest).not.toHaveBeenCalled();
  });

  it("128 concurrent simulated publication commands preserve distinct request versions", async () => {
    vi.mocked(backendRequest).mockResolvedValue(state());
    await Promise.all(
      Array.from({ length: 128 }, (_, n) =>
        publicationMutate("SESSION", ID, "archive", { version: n + 1 }),
      ),
    );
    expect(backendRequest).toHaveBeenCalledTimes(128);
    const versions = vi
      .mocked(backendRequest)
      .mock.calls.map((call) => (call[1] as { json: { version: number } }).json.version);
    expect(versions).toEqual(Array.from({ length: 128 }, (_, n) => n + 1));
  });

  it("simulates a 429/503 burst and propagates every upstream failure", async () => {
    const upstream = new ApiError({ status: 503, code: "BACKEND_UNAVAILABLE" });
    vi.mocked(backendRequest).mockRejectedValue(upstream);
    const results = await Promise.allSettled(
      Array.from({ length: 100 }, () =>
        publicationMutate("SESSION", ID, "archive", { version: 7 }),
      ),
    );
    expect(results).toHaveLength(100);
    expect(results.every((r) => r.status === "rejected" && r.reason === upstream)).toBe(true);
    expect(backendRequest).toHaveBeenCalledTimes(100);
  });
});

describe("B3 browser publication request behavior", () => {
  it("uses a protected same-origin no-store POST without bearer token", async () => {
    const fetcher = vi.fn().mockResolvedValue(makeResponse(200, state()));
    vi.stubGlobal("fetch", fetcher);
    await changePublication(ID, "publish", { version: 7, revision_id: REV });
    const [url, options] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/admin/articles/${ID}/publish`);
    expect(options).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    });
    expect(new Headers(options.headers).get("x-requested-with")).toBe("XMLHttpRequest");
    expect(JSON.parse(String(options.body))).toEqual({ version: 7, revision_id: REV });
    expect(JSON.stringify(options).toLowerCase()).not.toContain("authorization");
  });

  it.each([401, 404, 409, 429, 503])(
    "rejects HTTP %s, preserves error status, does not report success",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(makeResponse(status, { code: "VERSION_CONFLICT" })),
      );
      await expect(
        changePublication(ID, "publish", { version: 7, revision_id: REV }),
      ).rejects.toMatchObject({ status, code: "VERSION_CONFLICT" });
    },
  );

  it("rejects malformed successful publication responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(makeResponse(200, { status: "published" })));
    await expect(
      changePublication(ID, "publish", { version: 7, revision_id: REV }),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_RESPONSE" });
  });

  it("rejects invalid article ids before fetch", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    await expect(
      Promise.resolve().then(() =>
        changePublication("../outside", "publish", { version: 7, revision_id: REV }),
      ),
    ).rejects.toBeDefined();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("isolates one aborted browser mutation from a separate successful one", async () => {
    let calls = 0;
    const fetcher = vi.fn().mockImplementation(async () => {
      calls++;
      if (calls === 1) throw new TypeError("network lost");
      return makeResponse(200, state());
    });
    vi.stubGlobal("fetch", fetcher);
    const results = await Promise.allSettled([
      changePublication(ID, "publish", { version: 7, revision_id: REV }),
      changePublication(ID, "archive", { version: 7 }),
    ]);
    expect(results[0].status).toBe("rejected");
    expect(results[1].status).toBe("fulfilled");
  });
});
