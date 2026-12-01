import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { BlogBackNavigation } from "../blog-back-navigation";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const id = "11111111-1111-4111-8111-111111111111";

const destinations = [
  ["/blog/generation", "/blog", "بازگشت به مدیریت وبلاگ"],
  ["/blog/articles", "/blog", "بازگشت به مدیریت وبلاگ"],
  ["/blog/authors", "/blog", "بازگشت به مدیریت وبلاگ"],
  ["/blog/categories", "/blog", "بازگشت به مدیریت وبلاگ"],
  ["/blog/articles/new", "/blog/articles", "بازگشت به صفحه قبل"],
  [`/blog/articles/${id}`, "/blog/articles", "بازگشت به صفحه قبل"],
  [`/blog/articles/${id}/publication`, `/blog/articles/${id}`, "بازگشت به صفحه قبل"],
  [`/blog/articles/${id}/revisions`, `/blog/articles/${id}`, "بازگشت به صفحه قبل"],
] as const;

describe("blog hierarchical back navigation", () => {
  it.each(destinations)("shows a right-pointing return arrow on %s", (path, parent, label) => {
    vi.mocked(usePathname).mockReturnValue(path);

    render(<BlogBackNavigation />);

    const nav = screen.getByRole("navigation", {
      name: "ناوبری بازگشت وبلاگ",
    });

    const back = within(nav).getByRole("link", {
      name: label,
    });

    expect(back.getAttribute("href")).toBe(parent);
    expect(nav.querySelector("svg")).not.toBeNull();
    expect(nav.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it.each(["/blog", "/dashboard"])("does not show a back bar on %s", (path) => {
    vi.mocked(usePathname).mockReturnValue(path);

    render(<BlogBackNavigation />);

    expect(
      screen.queryByRole("navigation", {
        name: "ناوبری بازگشت وبلاگ",
      }),
    ).toBeNull();
  });
});
