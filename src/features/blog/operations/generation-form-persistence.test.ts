import { afterEach, describe, expect, it } from "vitest";

import {
  GENERATION_FORM_KEY,
  readGenerationForm,
  writeGenerationForm,
  clearGenerationForm,
} from "./generation-form-persistence";

afterEach(() => {
  window.localStorage.removeItem(GENERATION_FORM_KEY);
});

describe("durable generation form", () => {
  it("keeps the latest fields without any expiry", () => {
    const first = {
      topic: "مقاله آزمایشی",
      keywords: "الف\nب",
      products: [{ product_id: "P1" }],
    };

    expect(writeGenerationForm(first)).toBe(true);

    expect(readGenerationForm()).toEqual(first);

    expect(
      writeGenerationForm({
        ...first,
        topic: "ویرایش جدید",
      }),
    ).toBe(true);

    expect(readGenerationForm()?.topic).toBe("ویرایش جدید");
  });

  it("only explicit clearing removes the stored draft", () => {
    writeGenerationForm({
      topic: "باقی بماند",
    });

    expect(readGenerationForm()).not.toBeNull();

    expect(clearGenerationForm()).toBe(true);

    expect(readGenerationForm()).toBeNull();
  });

  it("ignores broken storage data without deleting it", () => {
    window.localStorage.setItem(GENERATION_FORM_KEY, "broken json");

    expect(readGenerationForm()).toBeNull();

    expect(window.localStorage.getItem(GENERATION_FORM_KEY)).toBe("broken json");
  });
});
