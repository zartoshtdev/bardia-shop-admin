import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  getSavedPreview,
  validateSavedArticle,
  changePublication,
  deleteSavedArticle,
  PublicationRequestError,
} from "../publication-client";

import { actionError, uncertain } from "../publication-messages";

const ARTICLE = "11111111-1111-4111-8111-111111111111";
const REVISION = "22222222-2222-4222-8222-222222222222";
const AT = "2026-11-03T12:00:00Z";

const BASE = `/api/admin/articles/${ARTICLE}`;

const state = {
  id: ARTICLE,
  status: "published",
  version: 3,
  published_revision_id: REVISION,
  scheduled_revision_id: null,
  scheduled_at: null,
  schedule_error: null,
  first_published_at: AT,
  published_at: AT,
};

const validation = {
  valid: false,
  errors: [
    {
      code: "ARTICLE_TEXT_REQUIRED",
      field: "content",
      message: "Missing text",
    },
  ],
  warnings: [],
};

const preview = {
  article: {
    id: ARTICLE,
    version: 2,
    working_revision_id: REVISION,
    draft: {
      title: "Draft",
      slug: "draft",
      content: {
        schema_version: 1,
        blocks: [],
      },
    },
  },
  context: {
    author: null,
    category: null,
    products: [],
    media: [],
    validation,
  },
};

function respond(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function intercept(body: unknown, status = 200) {
  const mock = vi.fn().mockResolvedValue(respond(body, status));

  vi.stubGlobal("fetch", mock);

  return mock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("publication browser client", () => {
  it("uses the same-origin BFF for saved preview", async () => {
    const fetchMock = intercept(preview);
    const controller = new AbortController();

    const result = await getSavedPreview(ARTICLE, controller.signal);

    expect(result.article.id).toBe(ARTICLE);

    const [path, init] = fetchMock.mock.calls[0];

    expect(path).toBe(`${BASE}/preview`);

    expect(init).toMatchObject({
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "manual",
    });

    expect(init.headers.get("Authorization")).toBeNull();

    expect(init.headers.get("X-Requested-With")).toBe("XMLHttpRequest");

    expect(init.signal).toBeDefined();
  });

  it("posts empty JSON and preserves valid=false", async () => {
    const fetchMock = intercept(validation);

    await expect(validateSavedArticle(ARTICLE)).resolves.toEqual(validation);

    const [path, init] = fetchMock.mock.calls[0];

    expect(path).toBe(`${BASE}/validate`);
    expect(init.method).toBe("POST");
    expect(init.body).toBe("{}");

    expect(init.headers.get("Content-Type")).toBe("application/json");
  });

  it("publishes the approved revision", async () => {
    const fetchMock = intercept(state);

    const body = {
      version: 2,
      revision_id: REVISION,
    };

    await expect(changePublication(ARTICLE, "publish", body)).resolves.toEqual(state);

    const [path, init] = fetchMock.mock.calls[0];

    expect(path).toBe(`${BASE}/publish`);
    expect(init.method).toBe("POST");

    expect(JSON.parse(init.body)).toEqual(body);
  });

  it("uses the schedule cancellation endpoint", async () => {
    const fetchMock = intercept(state);

    await changePublication(ARTICLE, "cancel", { version: 2 });

    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/schedule/cancel`);
  });

  it("preserves the JSON DELETE body", async () => {
    const fetchMock = intercept({
      id: ARTICLE,
      deleted: true,
      version: 4,
    });

    await deleteSavedArticle(ARTICLE, 3, "duplicate article");

    const [path, init] = fetchMock.mock.calls[0];

    expect(path).toBe(BASE);
    expect(init.method).toBe("DELETE");

    expect(JSON.parse(init.body)).toEqual({
      version: 3,
      reason: "duplicate article",
    });
  });

  it("preserves conflict status code and field", async () => {
    intercept(
      {
        code: "VERSION_CONFLICT",
        message: "Out of date",
        field: "version",
      },
      409,
    );

    await expect(
      changePublication(ARTICLE, "publish", {
        version: 2,
        revision_id: REVISION,
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: "VERSION_CONFLICT",
      field: "version",
    });
  });

  it("supports Nest-style errors", async () => {
    intercept(
      {
        statusCode: 400,
        message: "Bad Request",
        error: "Bad Request",
      },
      400,
    );

    await expect(validateSavedArticle(ARTICLE)).rejects.toMatchObject({
      status: 400,
      code: null,
    });
  });

  it("rejects malformed successful responses", async () => {
    intercept({
      success: true,
      data: state,
    });

    await expect(
      changePublication(ARTICLE, "publish", {
        version: 2,
        revision_id: REVISION,
      }),
    ).rejects.toMatchObject({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  });

  it("normalizes network errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Sensitive endpoint")));

    await expect(validateSavedArticle(ARTICLE)).rejects.toMatchObject({
      status: null,
      code: "NETWORK_ERROR",
    });
  });

  it("recognizes aborted requests", async () => {
    const controller = new AbortController();

    controller.abort();

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("cancelled", "AbortError")));

    await expect(getSavedPreview(ARTICLE, controller.signal)).rejects.toMatchObject({
      status: null,
      code: "ABORTED",
    });
  });

  it("classifies timeout as uncertain", () => {
    const error = new PublicationRequestError(null, "TIMEOUT");

    expect(actionError(error)).toContain("مهلت");
    expect(uncertain(error)).toBe(true);
  });

  it("handles shared article authentication errors", () => {
    const error = new ApiError({
      status: 401,
      code: "UNAUTHORIZED",
    });

    expect(actionError(error)).toContain("منقضی");
    expect(uncertain(error)).toBe(false);
  });

  it("distinguishes uncertain responses from conflicts", () => {
    expect(uncertain(new PublicationRequestError(502, "INVALID_RESPONSE"))).toBe(true);

    expect(uncertain(new PublicationRequestError(409, "VERSION_CONFLICT"))).toBe(false);
  });
});
