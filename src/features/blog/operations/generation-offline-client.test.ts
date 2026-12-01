import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { browserApi } from "@/shared/lib/api/browser-client";

import { createGeneration, fetchJob, fetchJobs, updateJob } from "./client";

vi.mock("@/shared/lib/api/browser-client", () => ({
  browserApi: vi.fn(),
}));

const previousOnline = Object.getOwnPropertyDescriptor(navigator, "onLine");

beforeEach(() => {
  Object.defineProperty(navigator, "onLine", {
    value: false,
    configurable: true,
  });
});

afterEach(() => {
  vi.resetAllMocks();

  if (previousOnline) {
    Object.defineProperty(navigator, "onLine", previousOnline);
  } else {
    Reflect.deleteProperty(navigator, "onLine");
  }
});

describe("AI generation API offline boundary", () => {
  it("does not call browserApi while offline", async () => {
    await expect(createGeneration({} as never, "anything")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });

    await expect(fetchJob("anything")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });

    await expect(updateJob("anything", "cancel")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });

    await expect(fetchJobs({} as never)).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });

    expect(browserApi).not.toHaveBeenCalled();
  });
});
