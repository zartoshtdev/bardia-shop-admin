import { readFileSync } from "node:fs";

import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { browserApi } from "@/shared/lib/api/browser-client";
import { saveArticle } from "../client";

vi.mock("@/shared/lib/api/browser-client", () => ({
  browserApi: vi.fn(),
}));

const file = (relative: string) => readFileSync(join(process.cwd(), relative), "utf8");

describe("AI-only article creation in admin UI", () => {
  it("redirects the old manual creation page", () => {
    const source = file("src/app/(dashboard)/blog/articles/new/page.tsx");

    expect(source).toContain('redirect("/blog/generation")');

    expect(source).not.toContain("ArticleForm");
  });

  it("links new article to AI generation", () => {
    const source = file("src/features/blog/articles/article-list.tsx");

    expect(source).toContain('href="/blog/generation"');

    expect(source).not.toContain('href="/blog/articles/new"');
  });

  it("blocks the legacy manual client POST", async () => {
    vi.mocked(browserApi).mockClear();

    await expect(
      saveArticle({
        title: "manual draft",
      }),
    ).rejects.toThrow("Manual article creation is disabled");

    expect(browserApi).not.toHaveBeenCalled();
  });

  it("keeps PATCH editing of existing articles", async () => {
    const id = "33333333-3333-4333-8333-333333333333";

    vi.mocked(browserApi).mockResolvedValueOnce({ id } as never);

    await saveArticle(
      {
        title: "Updated",
      },
      id,
    );

    expect(browserApi).toHaveBeenCalledWith(
      `/api/admin/articles/${id}`,
      expect.objectContaining({
        method: "PATCH",
        json: {
          title: "Updated",
        },
      }),
    );
  });
});
