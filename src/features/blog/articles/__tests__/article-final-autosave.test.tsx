import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArticleForm } from "../article-form";
import { getArticle, saveArticle } from "../client";
import { emptyArticleContent } from "../content";
import { ApiError } from "@/shared/lib/api/api-error";
import { t } from "../copy";
import type { ArticleDetail } from "../schema";
const nav = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));
vi.mock("../client", () => ({ getArticle: vi.fn(), saveArticle: vi.fn() }));
vi.mock("../reference-select", () => ({
  ReferenceSelect: ({ label }: { label: string }) => <span>{label}</span>,
}));
vi.mock("../content-editor", () => ({ ArticleContentEditor: () => <div data-testid="editor" /> }));
const ID = "11111111-1111-4111-8111-111111111111";
const REV = "22222222-2222-4222-8222-222222222222";
function article(patch: Partial<ArticleDetail> = {}): ArticleDetail {
  return {
    id: ID,
    version: 7,
    status: "draft",
    working_revision_id: REV,
    published_revision_id: null,
    scheduled_revision_id: null,
    scheduled_at: null,
    published_at: null,
    first_published_at: null,
    schedule_error: null,
    draft: {
      id: REV,
      title: "عنوان اصلی",
      slug: "original",
      content: emptyArticleContent(),
      excerpt: null,
      cover_media_id: null,
      author_id: null,
      category_id: null,
      seo_title: null,
      seo_description: null,
    },
    ...patch,
  };
}
const title = () => screen.getByRole("textbox", { name: t.title });
const save = () => screen.getByRole("button", { name: t.save });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getArticle).mockResolvedValue(article());
  vi.mocked(saveArticle).mockResolvedValue(article());
});
afterEach(() => vi.restoreAllMocks());

describe("B3 real article form editing, conflict and pressure behavior", () => {
  it("saves only changed metadata with the exact optimistic version", async () => {
    const updated = article({ version: 8, draft: { ...article().draft, title: "عنوان تازه" } });
    vi.mocked(saveArticle).mockResolvedValueOnce(updated);
    render(<ArticleForm id={ID} />);
    await waitFor(() => expect(title()).toHaveValue("عنوان اصلی"));
    fireEvent.change(title(), { target: { value: "عنوان تازه" } });
    fireEvent.click(save());
    await waitFor(() =>
      expect(saveArticle).toHaveBeenCalledWith({ title: "عنوان تازه", version: 7 }, ID),
    );
    await waitFor(() => expect(title()).toHaveValue("عنوان تازه"));
    await waitFor(() => expect(nav.refresh).toHaveBeenCalled());
  });

  it("does not save when no actual edits exist", async () => {
    render(<ArticleForm id={ID} />);
    await waitFor(() => expect(title()).toHaveValue("عنوان اصلی"));
    fireEvent.click(save());
    expect(saveArticle).not.toHaveBeenCalled();
  });

  it("hundreds of rapid save clicks result in at most one in-flight mutation", async () => {
    let release: ((value: ArticleDetail) => void) | undefined;
    vi.mocked(saveArticle).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    render(<ArticleForm id={ID} />);
    await waitFor(() => expect(title()).toHaveValue("عنوان اصلی"));
    fireEvent.change(title(), { target: { value: "به‌روزرسانی" } });
    const saveButton = save();
    for (let i = 0; i < 100; i++) fireEvent.click(saveButton);
    expect(saveArticle).toHaveBeenCalledTimes(1);
    release?.(article({ version: 8, draft: { ...article().draft, title: "به‌روزرسانی" } }));
    await waitFor(() => expect(nav.refresh).toHaveBeenCalled());
  });

  it("preserves local edits on version conflict and does not blindly retry", async () => {
    vi.mocked(saveArticle).mockRejectedValueOnce(
      new ApiError({ status: 409, code: "VERSION_CONFLICT" }),
    );
    vi.mocked(getArticle)
      .mockResolvedValueOnce(article())
      .mockResolvedValueOnce(article({ version: 8 }));
    render(<ArticleForm id={ID} />);
    await waitFor(() => expect(title()).toHaveValue("عنوان اصلی"));
    fireEvent.change(title(), { target: { value: "متن من" } });
    fireEvent.click(save());
    await waitFor(() =>
      expect(screen.getByText("تعارض نسخه", { selector: "h2" })).toBeInTheDocument(),
    );
    expect(title()).toHaveValue("متن من");
    expect(save()).toBeDisabled();
    expect(saveArticle).toHaveBeenCalledTimes(1);
  });

  it("preserves a newer edit made while the previous save is still in flight", async () => {
    let release: ((value: ArticleDetail) => void) | undefined;
    vi.mocked(saveArticle).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    vi.mocked(saveArticle).mockResolvedValueOnce(
      article({ version: 9, draft: { ...article().draft, title: "آخرین تغییر" } }),
    );
    render(<ArticleForm id={ID} />);
    await waitFor(() => expect(title()).toHaveValue("عنوان اصلی"));
    fireEvent.change(title(), { target: { value: "تغییر اول" } });
    fireEvent.click(save());
    await waitFor(() => expect(saveArticle).toHaveBeenCalledTimes(1));
    fireEvent.change(title(), { target: { value: "آخرین تغییر" } });
    release?.(article({ version: 8, draft: { ...article().draft, title: "تغییر اول" } }));
    await waitFor(() =>
      expect(screen.getByText(/ذخیره خودکار پس از توقف ویرایش/)).toBeInTheDocument(),
    );
    expect(title()).toHaveValue("آخرین تغییر");
    fireEvent.click(save());
    await waitFor(() =>
      expect(saveArticle).toHaveBeenCalledWith({ title: "آخرین تغییر", version: 8 }, ID),
    );
  });

  it("autosaves an existing article after an idle period", async () => {
    vi.mocked(saveArticle).mockResolvedValueOnce(
      article({ version: 8, draft: { ...article().draft, title: "ویرایش خودکار" } }),
    );
    render(<ArticleForm id={ID} />);
    await waitFor(() => expect(title()).toHaveValue("عنوان اصلی"));
    fireEvent.change(title(), { target: { value: "ویرایش خودکار" } });
    expect(saveArticle).not.toHaveBeenCalled();
    await waitFor(
      () => expect(saveArticle).toHaveBeenCalledWith({ title: "ویرایش خودکار", version: 7 }, ID),
      { timeout: 4000 },
    );
  });

  it("a timed-out new article cannot be submitted again blindly", async () => {
    vi.mocked(saveArticle).mockRejectedValueOnce(new ApiError({ status: null, code: "TIMEOUT" }));
    render(<ArticleForm />);
    fireEvent.change(title(), { target: { value: "مقاله آزمایشی" } });
    fireEvent.click(save());
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(t.uncertainSave));
    expect(save()).toBeDisabled();
    expect(saveArticle).toHaveBeenCalledTimes(1);
    expect(nav.push).not.toHaveBeenCalled();
  });
});
