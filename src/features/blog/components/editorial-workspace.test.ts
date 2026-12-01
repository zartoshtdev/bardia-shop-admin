import { beforeEach, describe, expect, it } from "vitest";

import { readEditorialView, writeEditorialView } from "./editorial-workspace";

beforeEach(() => {
  sessionStorage.clear();
});

describe("editorial workspace view", () => {
  it("remembers author and category creation separately", () => {
    sessionStorage.setItem(
      "bardia:workspace:server-session:v1",
      "11111111-1111-4111-8111-111111111111",
    );

    writeEditorialView("authors", {
      mode: "new",
    });

    writeEditorialView("categories", {
      mode: "new",
    });

    expect(readEditorialView("authors")).toEqual({ mode: "new" });

    expect(readEditorialView("categories")).toEqual({ mode: "new" });
  });

  it("clears only the selected editorial view", () => {
    sessionStorage.setItem(
      "bardia:workspace:server-session:v1",
      "11111111-1111-4111-8111-111111111111",
    );

    writeEditorialView("authors", {
      mode: "edit",
      id: "a_123",
    });

    writeEditorialView("categories", {
      mode: "new",
    });

    writeEditorialView("authors", null);

    expect(readEditorialView("authors")).toBeNull();

    expect(readEditorialView("categories")).toEqual({ mode: "new" });
  });

  it("requires an authenticated workspace session marker", () => {
    sessionStorage.setItem("bardia:workspace:list:v1:editorial:view:authors", '{"mode":"new"}');

    expect(readEditorialView("authors")).toBeNull();
  });
});
