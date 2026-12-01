import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib/api/api-error";
import { getArticle, saveArticle } from "../client";
import { emptyArticleContent } from "../content";
import { t } from "../copy";
import { ArticleForm } from "../article-form";

import { fieldsFrom, payloadOf, suggestedSlug, errorMessage } from "../article-form-utils";

import type { ArticleDetail } from "../schema";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => nav,
}));

vi.mock("../client", () => ({
  getArticle: vi.fn(),
  saveArticle: vi.fn(),
}));

vi.mock("../reference-select", () => ({
  ReferenceSelect: ({ label }: { label: string }) => <div>{label}</div>,
}));

vi.mock("../content-editor", () => ({
  ArticleContentEditor: () => <div data-testid="content-editor" />,
}));

const ID = "11111111-1111-4111-8111-111111111111";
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
    title: "Original title",
    slug: "original-title",
    content: emptyArticleContent(),

    excerpt: null,
    cover_media_id: null,
    author_id: null,
    category_id: null,
    seo_title: null,
    seo_description: null,
  },
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getArticle).mockResolvedValue(article);
});

describe("ArticleForm extraction compatibility", () => {
  it("preserves Persian slug generation", () => {
    expect(suggestedSlug("کرم  صورت! ")).toBe("کرم-صورت");
  });

  it("preserves nullable server metadata", () => {
    expect(fieldsFrom(article)).toMatchObject({
      title: "Original title",
      excerpt: "",
      cover_media_id: "",
      author_id: "",
      category_id: "",
    });
  });

  it("preserves nullable request payloads", () => {
    const result = payloadOf({
      ...fieldsFrom(article),
      cover_media_id: "  ",
    });

    expect(result).toMatchObject({
      title: "Original title",
      cover_media_id: null,
      author_id: null,
      category_id: null,
    });
  });

  it("preserves version conflict messages", () => {
    const error = new ApiError({
      status: 409,
      code: "VERSION_CONFLICT",
      message: "Conflict",
    });

    expect(errorMessage(error)).toBe(t.versionConflict);
  });

  it("renders the create form and block editor", () => {
    render(<ArticleForm />);

    expect(
      screen.getByRole("heading", {
        name: t.newArticle,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("textbox", {
        name: t.title,
      }),
    ).toHaveAttribute("maxlength", "200");

    expect(screen.getByTestId("content-editor")).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: t.save,
      }),
    ).toBeEnabled();
  });

  it("hides the article slug field while preserving automatic slug generation", async () => {
    vi.mocked(saveArticle).mockResolvedValueOnce(article);

    render(<ArticleForm />);

    expect(
      screen.queryByRole("textbox", {
        name: new RegExp("^" + t.slug),
      }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: t.title }), {
      target: { value: "کرم برای پوست" },
    });

    fireEvent.click(screen.getByRole("button", { name: t.save }));

    await waitFor(() => {
      expect(saveArticle).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "کرم برای پوست",
          slug: "کرم-برای-پوست",
        }),
        undefined,
      );
    });
  });

  it("preserves article creation and navigation", async () => {
    vi.mocked(saveArticle).mockResolvedValueOnce(article);

    render(<ArticleForm />);

    fireEvent.change(screen.getByRole("textbox", { name: t.title }), {
      target: { value: "مقاله جدید" },
    });

    fireEvent.click(screen.getByRole("button", { name: t.save }));

    await waitFor(() => {
      expect(saveArticle).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "مقاله جدید",
          slug: "مقاله-جدید",
          content: {
            schema_version: 1,
            blocks: [],
          },
        }),
        undefined,
      );

      expect(nav.push).toHaveBeenCalledWith(`/blog/articles/${ID}`);
    });
  });

  it("preserves existing article loading", async () => {
    render(<ArticleForm id={ID} />);

    await waitFor(() => {
      expect(screen.getByRole("textbox", { name: t.title })).toHaveValue("Original title");
    });

    expect(getArticle).toHaveBeenCalledWith(ID, expect.any(AbortSignal));

    expect(
      screen.getByRole("heading", {
        name: t.editArticle,
      }),
    ).toBeInTheDocument();
  });
});
