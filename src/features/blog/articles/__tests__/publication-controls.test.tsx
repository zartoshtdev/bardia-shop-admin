import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getArticle } from "../client";
import { changePublication, validateSavedArticle } from "../publication-client";
import { PublicationControls } from "../publication-controls";
import type { ArticleDetail } from "../schema";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("../client", () => ({
  getArticle: vi.fn(),
}));

vi.mock("../publication-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../publication-client")>();

  return {
    ...actual,
    validateSavedArticle: vi.fn(),
    changePublication: vi.fn(),
    deleteSavedArticle: vi.fn(),
  };
});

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

const reloadLabel = "بررسی مجدد وضعیت سرور";
const archiveLabel = "بایگانی";

beforeEach(() => {
  vi.resetAllMocks();

  vi.mocked(getArticle).mockResolvedValue(article);

  vi.mocked(validateSavedArticle).mockResolvedValue({
    valid: true,
    errors: [],
    warnings: [],
  });
});

async function ready() {
  await waitFor(() => {
    expect(screen.getByRole("button", { name: archiveLabel })).toBeEnabled();
  });
}

describe("publication controls fail closed", () => {
  it("rejects a wrong article ID", async () => {
    vi.mocked(getArticle).mockResolvedValueOnce({
      ...article,
      id: "33333333-3333-4333-8333-333333333333",
    });

    render(<PublicationControls id={ID} />);

    expect(
      await screen.findByText("اطلاعات وضعیت سرور معتبر نیست؛ عملیات مسدود است."),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: archiveLabel })).toBeDisabled();

    expect(changePublication).not.toHaveBeenCalled();
  });

  it("disables stale actions if article reload fails", async () => {
    vi.mocked(getArticle)
      .mockResolvedValueOnce(article)
      .mockRejectedValueOnce(new Error("offline"));

    render(<PublicationControls id={ID} />);

    await ready();

    fireEvent.click(screen.getByRole("button", { name: reloadLabel }));

    await screen.findByText("درخواست انجام نشد؛ وضعیت سرور را بررسی کنید.");

    expect(screen.getByRole("button", { name: archiveLabel })).toBeDisabled();

    expect(screen.queryByText(/نسخه کاری:/)).not.toBeInTheDocument();

    expect(changePublication).not.toHaveBeenCalled();
  });

  it("disables stale actions if validation reload fails", async () => {
    vi.mocked(validateSavedArticle)
      .mockResolvedValueOnce({
        valid: true,
        errors: [],
        warnings: [],
      })
      .mockRejectedValueOnce(new Error("offline"));

    render(<PublicationControls id={ID} />);

    await ready();

    fireEvent.click(screen.getByRole("button", { name: reloadLabel }));

    await screen.findByText("درخواست انجام نشد؛ وضعیت سرور را بررسی کنید.");

    expect(screen.getByRole("button", { name: archiveLabel })).toBeDisabled();

    expect(changePublication).not.toHaveBeenCalled();
  });

  it("unlocks only after a later successful reload", async () => {
    vi.mocked(getArticle)
      .mockResolvedValueOnce(article)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(article);

    render(<PublicationControls id={ID} />);

    await ready();

    fireEvent.click(screen.getByRole("button", { name: reloadLabel }));

    await screen.findByText("درخواست انجام نشد؛ وضعیت سرور را بررسی کنید.");

    expect(screen.getByRole("button", { name: archiveLabel })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: reloadLabel }));

    await ready();

    expect(screen.getByRole("button", { name: archiveLabel })).toBeEnabled();
  });

  it("locks actions when the preflight version changed", async () => {
    vi.mocked(getArticle)
      .mockResolvedValueOnce(article)
      .mockResolvedValueOnce({
        ...article,
        version: article.version + 1,
      });

    render(<PublicationControls id={ID} />);

    await ready();

    fireEvent.click(screen.getByRole("button", { name: archiveLabel }));

    expect(
      await screen.findByText("نسخه سرور تغییر کرده است؛ دوباره بارگذاری و بررسی کنید."),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: archiveLabel })).toBeDisabled();

    expect(changePublication).not.toHaveBeenCalled();
  });
});
