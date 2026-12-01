// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/server/session/admin-session", () => ({
  readAdminSessionToken: vi.fn(),
}));

vi.mock("../publication-service", () => ({
  publicationPreview: vi.fn(),
  publicationValidate: vi.fn(),
  publicationMutate: vi.fn(),
  publicationDelete: vi.fn(),
}));

import { readAdminSessionToken } from "@/server/session/admin-session";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  publicationPreview,
  publicationValidate,
  publicationMutate,
  publicationDelete,
} from "../publication-service";

import {
  publicationPreviewHandler,
  publicationActionHandler,
  type PublicationContext,
} from "../publication-handlers";

const ORIGIN = "http://localhost:3001";

const ARTICLE_ID = "11111111-1111-4111-8111-111111111111";

const REVISION_ID = "22222222-2222-4222-8222-222222222222";

const TOKEN = "a".repeat(43);

const context: PublicationContext = {
  params: Promise.resolve({
    id: ARTICLE_ID,
  }),
};

function mutationRequest(
  body: string,
  extra: Record<string, string> = {},
  method: "POST" | "DELETE" = "POST",
): Request {
  return new Request(`${ORIGIN}/api/admin/articles/${ARTICLE_ID}/publish`, {
    method,
    headers: {
      Origin: ORIGIN,
      "X-Requested-With": "XMLHttpRequest",
      "Sec-Fetch-Site": "same-origin",
      "Content-Type": "application/json",
      ...extra,
    },
    body,
  });
}

beforeEach(() => {
  vi.resetAllMocks();

  vi.stubEnv("ADMIN_APP_ORIGIN", ORIGIN);

  vi.mocked(readAdminSessionToken).mockResolvedValue(TOKEN);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("publication BFF security", () => {
  it("keeps unauthenticated preview private", async () => {
    vi.mocked(readAdminSessionToken).mockResolvedValueOnce(null);

    const response = await publicationPreviewHandler(new Request(`${ORIGIN}/preview`), context);

    expect(response.status).toBe(401);

    expect(response.headers.get("X-Robots-Tag")).toContain("noindex");

    expect(response.headers.get("Cache-Control")).toContain("no-store");

    expect(publicationPreview).not.toHaveBeenCalled();
  });

  it("keeps authenticated preview noindex", async () => {
    vi.mocked(publicationPreview).mockResolvedValueOnce(
      {} as Awaited<ReturnType<typeof publicationPreview>>,
    );

    const response = await publicationPreviewHandler(new Request(`${ORIGIN}/preview`), context);

    expect(response.status).toBe(200);

    expect(response.headers.get("X-Robots-Tag")).toContain("noindex");

    expect(publicationPreview).toHaveBeenCalledWith(TOKEN, ARTICLE_ID);
  });

  it("rejects cross-site mutations", async () => {
    const response = await publicationActionHandler(
      mutationRequest("{}", {
        "Sec-Fetch-Site": "cross-site",
      }),
      context,
      "publish",
    );

    expect(response.status).toBe(403);

    expect((await response.json()).code).toBe("CSRF_REJECTED");

    expect(readAdminSessionToken).not.toHaveBeenCalled();
  });

  it("rejects missing admin session", async () => {
    vi.mocked(readAdminSessionToken).mockResolvedValueOnce(null);

    const response = await publicationActionHandler(mutationRequest("{}"), context, "publish");

    expect(response.status).toBe(401);

    expect(publicationMutate).not.toHaveBeenCalled();
  });

  it("forwards approved revision and version", async () => {
    vi.mocked(publicationMutate).mockResolvedValueOnce(
      {} as Awaited<ReturnType<typeof publicationMutate>>,
    );

    const body = {
      version: 3,
      revision_id: REVISION_ID,
    };

    const response = await publicationActionHandler(
      mutationRequest(JSON.stringify(body)),
      context,
      "publish",
    );

    expect(response.status).toBe(200);

    expect(publicationMutate).toHaveBeenCalledWith(TOKEN, ARTICLE_ID, "publish", body);
  });

  it("rejects oversized JSON", async () => {
    const response = await publicationActionHandler(
      mutationRequest(
        JSON.stringify({
          extra: "x".repeat(10000),
        }),
      ),
      context,
      "publish",
    );

    expect(response.status).toBe(413);

    expect(publicationMutate).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const response = await publicationActionHandler(mutationRequest("{"), context, "publish");

    expect(response.status).toBe(400);

    expect(publicationMutate).not.toHaveBeenCalled();
  });

  it("requires empty validation body", async () => {
    const response = await publicationActionHandler(
      mutationRequest(
        JSON.stringify({
          unexpected: true,
        }),
      ),
      context,
      "validate",
    );

    expect(response.status).toBe(400);

    expect(publicationValidate).not.toHaveBeenCalled();
  });

  it("preserves backend conflict codes", async () => {
    vi.mocked(publicationDelete).mockRejectedValueOnce(
      new ApiError({
        status: 409,
        code: "VERSION_CONFLICT",
        message: "Conflict",
      }),
    );

    const response = await publicationActionHandler(
      mutationRequest(
        JSON.stringify({
          version: 3,
          reason: "duplicate",
        }),
        {},
        "DELETE",
      ),
      context,
      "delete",
    );

    expect(response.status).toBe(409);

    expect((await response.json()).code).toBe("VERSION_CONFLICT");
  });
});
