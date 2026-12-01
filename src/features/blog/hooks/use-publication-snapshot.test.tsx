import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getArticle } from "../articles/client";
import { validateSavedArticle } from "../articles/publication-client";
import type { ArticleDetail } from "../articles/schema";
import { usePublicationSnapshot } from "./use-publication-snapshot";

vi.mock("../articles/client", () => ({ getArticle: vi.fn() }));

vi.mock("../articles/publication-client", () => ({
  validateSavedArticle: vi.fn(),
}));

const ID = "11111111-1111-4111-8111-111111111111";
const OTHER = "33333333-3333-4333-8333-333333333333";
const REVISION = "22222222-2222-4222-8222-222222222222";

const article: ArticleDetail = {
  id: ID,
  status: "draft",
  version: 3,
  working_revision_id: REVISION,
  published_revision_id: null,
  scheduled_revision_id: null,
  scheduled_at: null,
  first_published_at: null,
  published_at: null,
  schedule_error: null,

  draft: {
    id: REVISION,
    title: "Draft",
    slug: "draft",
    content: {
      schema_version: 1,
      blocks: [],
    },
    excerpt: "",
    cover_media_id: null,
    author_id: null,
    category_id: null,
    seo_title: "",
    seo_description: "",
  },
};

beforeEach(() => {
  vi.resetAllMocks();

  vi.mocked(getArticle).mockResolvedValue(article);

  vi.mocked(validateSavedArticle).mockResolvedValue({
    valid: true,
    errors: [],
    warnings: [],
  });
});

describe("publication snapshot hook", () => {
  it("loads article and validation together", async () => {
    const { result } = renderHook(() => usePublicationSnapshot(ID));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.article?.id).toBe(ID);
    expect(result.current.validation?.valid).toBe(true);
    expect(result.current.locked).toBe(false);
    expect(result.current.error).toBe("");
  });

  it("rejects an unrelated article response", async () => {
    vi.mocked(getArticle).mockResolvedValueOnce({
      ...article,
      id: OTHER,
    });

    const { result } = renderHook(() => usePublicationSnapshot(ID));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.article).toBeNull();
    expect(result.current.validation).toBeNull();
    expect(result.current.locked).toBe(true);
    expect(result.current.error).toContain("معتبر نیست");
  });

  it("refuses busy refresh and clears data after failed retry", async () => {
    const { result } = renderHook(() => usePublicationSnapshot(ID));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    act(() => {
      result.current.reloadFromServer(true);
    });

    expect(getArticle).toHaveBeenCalledTimes(1);

    vi.mocked(getArticle).mockRejectedValueOnce(new Error("offline"));

    act(() => {
      result.current.reloadFromServer(false);
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.locked).toBe(true);
    });

    expect(result.current.article).toBeNull();
    expect(result.current.validation).toBeNull();
    expect(result.current.error).not.toBe("");
  });

  it("ignores stale responses after switching article IDs", async () => {
    const pending: {
      resolve?: (value: ArticleDetail) => void;
    } = {};

    vi.mocked(getArticle).mockImplementation((id) => {
      if (id === ID) {
        return new Promise<ArticleDetail>((resolve) => {
          pending.resolve = resolve;
        });
      }

      return Promise.resolve({
        ...article,
        id: OTHER,
      });
    });

    const { result, rerender } = renderHook(
      ({ id }: { id: string }) => usePublicationSnapshot(id),
      {
        initialProps: {
          id: ID,
        },
      },
    );

    rerender({
      id: OTHER,
    });

    await waitFor(() => {
      expect(result.current.article?.id).toBe(OTHER);
    });

    await act(async () => {
      pending.resolve?.(article);
    });

    expect(result.current.article?.id).toBe(OTHER);
    expect(result.current.locked).toBe(false);
  });
});
