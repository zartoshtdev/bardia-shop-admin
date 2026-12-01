import {
  describe,
  expect,
  it,
} from "vitest";

import {
  auditFilterSchema,
  auditPageSchema,
} from "./audit-schema";

const CATEGORY_ID =
  "11111111-1111-4111-8111-111111111111";

const EVENT_ID =
  "22222222-2222-4222-8222-222222222222";

describe("audit schemas", () => {
  const event = {
    id: EVENT_ID,
    actor: "shared-admin",
    action: "created",
    entity: "categories",
    entity_id: CATEGORY_ID,
    before_value: null,
    after_value: {
      id: CATEGORY_ID,
      name: "مراقبت پوست",
    },
    reason: null,
    created_at: "2026-10-01T10:00:00.000Z",
  };

  it("accepts the documented audit page", () => {
    const response = {
      items: [event],
      total: 1,
      page: 1,
      limit: 20,
      pages: 1,
    };

    expect(
      auditPageSchema.parse(response),
    ).toEqual(response);
  });

  it("accepts an empty audit page", () => {
    expect(
      auditPageSchema.safeParse({
        items: [],
        total: 0,
        page: 1,
        limit: 20,
        pages: 0,
      }).success,
    ).toBe(true);
  });

  it("rejects a wrapped response", () => {
    expect(
      auditPageSchema.safeParse({
        data: {
          items: [],
        },
      }).success,
    ).toBe(false);
  });

  it("accepts categories as the plural entity", () => {
    expect(
      auditFilterSchema.safeParse({
        entity: "categories",
        entity_id: CATEGORY_ID,
        page: 1,
      }).success,
    ).toBe(true);
  });

  it("accepts attribute as the singular entity", () => {
    expect(
      auditFilterSchema.safeParse({
        entity: "attribute",
        entity_id: CATEGORY_ID,
        page: 1,
      }).success,
    ).toBe(true);
  });

  it.each([
    "category",
    "attributes",
    "brands",
  ])("rejects unsupported entity %s", (entity) => {
    expect(
      auditFilterSchema.safeParse({
        entity,
        entity_id: CATEGORY_ID,
        page: 1,
      }).success,
    ).toBe(false);
  });

  it("rejects invalid pagination", () => {
    for (const page of [
      0,
      -1,
      1.5,
      "2",
      100_001,
    ]) {
      expect(
        auditFilterSchema.safeParse({
          entity: "categories",
          entity_id: CATEGORY_ID,
          page,
        }).success,
      ).toBe(false);
    }
  });

  it("rejects invalid entity identifiers", () => {
    expect(
      auditFilterSchema.safeParse({
        entity: "categories",
        entity_id: "invalid",
        page: 1,
      }).success,
    ).toBe(false);
  });

  it("rejects audit events with invalid timestamps", () => {
    expect(
      auditPageSchema.safeParse({
        items: [
          {
            ...event,
            created_at: "not-a-date",
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        pages: 1,
      }).success,
    ).toBe(false);
  });
});