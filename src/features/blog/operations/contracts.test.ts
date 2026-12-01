import { afterEach, describe, expect, it, vi } from "vitest";

import { generationRequest, operationsQuery, jobPage, deliveryPage } from "./contracts";

import { beginRecovery, loadRecovery, saveRecovery, clearRecovery } from "./recovery";

const ID = "11111111-1111-4111-8111-111111111111";

const scope = "0123456789abcdef01234567";

const input = {
  topic: "کرم پوست",
  goal: "educational",
  tone: "friendly",
  length: "medium",
  keywords: [],
  author_id: ID,
  category_id: ID,
  selected_products: [],
} as const;

afterEach(() => vi.unstubAllGlobals());

describe("generation and delivery contract", () => {
  it("accepts a minimal valid job without products", () => {
    expect(generationRequest.safeParse(input).success).toBe(true);
  });

  it("rejects duplicate product references", () => {
    const product = {
      product_id: ID,
      display_type: "product_card",
      placement: "end",
    };

    expect(
      generationRequest.safeParse({
        ...input,
        selected_products: [product, product],
      }).success,
    ).toBe(false);
  });

  it("requires section number only for after_section", () => {
    const product = {
      product_id: ID,
      display_type: "product_card",
      placement: "after_section",
    };

    expect(
      generationRequest.safeParse({
        ...input,
        selected_products: [product],
      }).success,
    ).toBe(false);

    expect(
      generationRequest.safeParse({
        ...input,
        selected_products: [
          {
            ...product,
            section_number: 2,
          },
        ],
      }).success,
    ).toBe(true);

    expect(
      generationRequest.safeParse({
        ...input,
        selected_products: [
          {
            ...product,
            placement: "end",
            section_number: 2,
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported job filters", () => {
    expect(
      operationsQuery.safeParse({
        status: "queued",
      }).success,
    ).toBe(false);

    expect(
      operationsQuery.safeParse({
        limit: "40",
      }).success,
    ).toBe(false);
  });

  it("rejects wrapped or incomplete responses", () => {
    expect(
      jobPage.safeParse({
        success: true,
        data: [],
      }).success,
    ).toBe(false);

    expect(
      deliveryPage.safeParse({
        items: [],
      }).success,
    ).toBe(false);
  });

  it("persists the exact request with the same key for uncertain replay", () => {
    const storage = window.sessionStorage;

    storage.clear();

    const parsed = generationRequest.parse(input);

    vi.stubGlobal("crypto", {
      randomUUID: () => ID,
    });

    const record = beginRecovery(parsed, Date.now());

    saveRecovery(scope, record, storage);

    expect(loadRecovery(scope, storage)).toEqual(record);

    clearRecovery(scope, storage);

    expect(loadRecovery(scope, storage)).toBeNull();
  });

  it("expires old recovery records", () => {
    const storage = window.sessionStorage;

    storage.clear();

    vi.stubGlobal("crypto", {
      randomUUID: () => ID,
    });

    const record = beginRecovery(generationRequest.parse(input), 100);

    saveRecovery(scope, record, storage);

    expect(loadRecovery(scope, storage, 100 + 25 * 3600_000)).toBeNull();
  });
});
