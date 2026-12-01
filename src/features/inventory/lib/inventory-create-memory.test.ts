import { beforeEach, describe, expect, it } from "vitest";

import {
  clearInventoryLotMemory,
  emptyInventoryPicker,
  markInventoryLotPending,
  readInventoryLotMemory,
  writeInventoryLotMemory,
  type InventoryLotMemory,
} from "./inventory-create-memory";

const sample = (): InventoryLotMemory => ({
  productId: "product_1",
  variantId: "variant_1",
  batchCode: "A-100",
  expiresOn: "2027-01-01",
  quantityText: "۱۲",
  sellable: true,
  reason: "محموله جدید",
  expiredAccepted: false,
  picker: {
    draft: "test",
    submitted: "test",
    page: 2,
  },
  status: "editing",
});

beforeEach(() => {
  sessionStorage.clear();

  sessionStorage.setItem("bardia.workspace.session.v1", "11111111-1111-4111-8111-111111111111");
});

describe("inventory lot creation persistence", () => {
  it("retains the entire creation step", () => {
    expect(writeInventoryLotMemory(sample())).toBe(true);

    expect(readInventoryLotMemory()).toEqual(sample());
  });

  it("remembers an empty creation step", () => {
    const data = sample();

    data.productId = null;
    data.variantId = "";
    data.picker = emptyInventoryPicker();

    expect(writeInventoryLotMemory(data)).toBe(true);

    expect(readInventoryLotMemory()?.productId).toBeNull();
  });

  it("keeps an in-flight POST blocked after refresh", () => {
    writeInventoryLotMemory(sample());

    expect(markInventoryLotPending(true)).toBe(true);

    expect(readInventoryLotMemory()?.status).toBe("pending");
  });

  it("returns to editing after a definitive failure", () => {
    writeInventoryLotMemory(sample());

    markInventoryLotPending(true);
    markInventoryLotPending(false);

    expect(readInventoryLotMemory()?.status).toBe("editing");
  });

  it("clears the workflow after cancel or success", () => {
    writeInventoryLotMemory(sample());

    clearInventoryLotMemory();

    expect(readInventoryLotMemory()).toBeNull();

    expect(localStorage.getItem("bardia:workspace:inventory-create:v1")).toBeNull();
  });

  it("restores from persistent storage after session storage is cleared", () => {
    writeInventoryLotMemory(sample());

    sessionStorage.clear();

    expect(readInventoryLotMemory()).toEqual(sample());
  });

  it("survives workspace session marker rotation on refresh", () => {
    writeInventoryLotMemory(sample());

    sessionStorage.setItem("bardia.workspace.session.v1", "different-session");

    expect(readInventoryLotMemory()).toEqual(sample());
  });

  it("does not restore a cancelled workflow", () => {
    writeInventoryLotMemory(sample());

    clearInventoryLotMemory();

    expect(readInventoryLotMemory()).toBeNull();
  });

  it("rejects unsafe saved product paths", () => {
    const data = sample();

    data.productId = "../../unsafe";

    expect(writeInventoryLotMemory(data)).toBe(false);

    expect(readInventoryLotMemory()).toBeNull();
  });
});
