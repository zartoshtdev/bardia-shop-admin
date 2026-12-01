import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import type { EditorialKind, EditorialRecord } from "../schemas/editorial";
import { ui } from "../shared/ui-copy";
import { EditorialManager } from "./editorial-manager";
import { EditorialForm } from "./editorial-form";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  upload: vi.fn(),
  reload: vi.fn(),
  update: vi.fn(),
  routerPush: vi.fn(),
  rows: [] as unknown[],
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.routerPush,
  }),
}));

vi.mock("../api/editorial-api", () => ({ saveEditorial: mocks.save }));

vi.mock("@/features/products/api/media-api", () => ({
  uploadProductImage: mocks.upload,
  MediaValidationError: class extends Error {},
}));

vi.mock("../hooks/use-editorial-list", () => ({
  useEditorialList: () => ({
    filters: { q: "", status: "all", sort: "newest", page: 1, limit: 20 },
    update: mocks.update,
    reload: mocks.reload,
    loadState: "ready",
    error: "",
    data: {
      items: mocks.rows,
      total: mocks.rows.length,
      page: 1,
      limit: 20,
      pages: 1,
    },
  }),
}));

const id = "11111111-1111-4111-8111-111111111111";
const mediaId = "22222222-2222-4222-8222-222222222222";

function record(kind: EditorialKind): EditorialRecord {
  const shared = {
    id,
    active: true,
    version: 4,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };

  return kind === "authors"
    ? {
        ...shared,
        display_name: "نویسنده آزمایشی",
        bio: "",
        avatar_media_id: mediaId,
      }
    : {
        ...shared,
        name: "دسته آزمایشی",
        slug: "skin-care",
        position: 0,
      };
}

let host: HTMLDivElement;
let root: Root;
let originalCreate: PropertyDescriptor | undefined;
let originalRevoke: PropertyDescriptor | undefined;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // Support existing Vitest configurations using the classic JSX transform.
  vi.stubGlobal("React", React);

  mocks.rows = [];
  mocks.save.mockReset().mockResolvedValue({});
  mocks.upload.mockReset().mockResolvedValue({ id: mediaId });

  originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
  originalRevoke = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");

  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => "blob:test-preview"),
  });

  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });

  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();

  if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
  else Reflect.deleteProperty(URL, "createObjectURL");

  if (originalRevoke) Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
  else Reflect.deleteProperty(URL, "revokeObjectURL");

  vi.unstubAllGlobals();
});

async function click(button: HTMLButtonElement) {
  await act(async () => button.click());
}

async function name(value: string) {
  const input = host.querySelector<HTMLInputElement>('input[maxlength="120"]')!;

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);

    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function chooseImage(type = "image/png") {
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  const file = new File([new Uint8Array(64)], "avatar.png", { type });

  await act(async () => {
    Object.defineProperty(input, "files", {
      configurable: true,
      value: [file],
    });

    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    host
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

async function mountForm(
  kind: EditorialKind = "authors",
  existing: EditorialRecord | null = null,
  onSaved = vi.fn(),
) {
  await act(async () =>
    root.render(
      <EditorialForm kind={kind} record={existing} onClose={vi.fn()} onSaved={onSaved} />,
    ),
  );
}

describe.each(["authors", "categories"] as const)("%s page separation", (kind) => {
  it("shows only the form while creating and restores the list with the back arrow", async () => {
    mocks.rows = [record(kind)];

    await act(async () => root.render(<EditorialManager kind={kind} />));

    const add = [...host.querySelectorAll("button")].find((button) =>
      button.textContent?.includes(ui.add),
    )!;

    await click(add);

    expect(host.querySelector("form")).not.toBeNull();
    expect(host.querySelector('input[type="search"]')).toBeNull();
    expect(host.querySelector("article")).toBeNull();
    expect(host.querySelector("nav")).toBeNull();

    const back = host.querySelector<HTMLButtonElement>('button[aria-label^="بازگشت به فهرست"]')!;

    expect(back.querySelector("svg")).not.toBeNull();
    await click(back);

    expect(host.querySelector("form")).toBeNull();
    expect(host.querySelector("article")).not.toBeNull();
  });

  it("hides list and filters while editing an existing record", async () => {
    mocks.rows = [record(kind)];
    await act(async () => root.render(<EditorialManager kind={kind} />));

    await click(host.querySelector<HTMLButtonElement>("article button")!);

    expect(host.querySelector('input[type="search"]')).toBeNull();
    expect(host.querySelector("article")).toBeNull();
    expect(host.querySelector<HTMLInputElement>('input[maxlength="120"]')!.value).toBe(
      kind === "authors" ? "نویسنده آزمایشی" : "دسته آزمایشی",
    );
  });
});

describe("author image and save lifecycle", () => {
  it("removes the UUID input and does not put an image picker on category forms", async () => {
    await mountForm();

    expect(host.querySelector('input[placeholder="UUID"]')).toBeNull();
    expect(host.querySelector('input[type="file"]')).not.toBeNull();

    await act(async () => root.render(null));
    await mountForm("categories");

    expect(host.querySelector('input[type="file"]')).toBeNull();
  });

  it("previews without uploading, then uploads before saving the real media ID", async () => {
    await mountForm();
    await name("نویسنده جدید");
    await chooseImage();

    expect(mocks.upload).not.toHaveBeenCalled();
    expect(host.querySelector("img")?.getAttribute("src")).toBe("blob:test-preview");

    await submit();

    expect(mocks.upload).toHaveBeenCalledTimes(1);
    expect(mocks.save).toHaveBeenCalledWith(
      "authors",
      expect.objectContaining({ avatar_media_id: mediaId }),
      undefined,
    );
  });

  it("does not upload for invalid author data", async () => {
    await mountForm();
    await chooseImage();
    await submit();

    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("keeps fields and selected image when upload fails; author is not saved", async () => {
    mocks.upload.mockRejectedValue(new Error("upload failed"));

    await mountForm();
    await name("نام محفوظ");
    await chooseImage();
    await submit();

    expect(mocks.save).not.toHaveBeenCalled();
    expect(host.textContent).toContain("اطلاعات نویسنده ذخیره نشد");
    expect(host.querySelector<HTMLInputElement>('input[maxlength="120"]')!.value).toBe("نام محفوظ");
    expect(host.querySelector("img")?.getAttribute("src")).toBe("blob:test-preview");
  });

  it("retries saving without reuploading an already uploaded image", async () => {
    mocks.save.mockRejectedValueOnce(new Error("save failed")).mockResolvedValue({});

    await mountForm();
    await name("نویسنده");
    await chooseImage();
    await submit();
    await submit();

    expect(mocks.upload).toHaveBeenCalledTimes(1);
    expect(mocks.save).toHaveBeenCalledTimes(2);
  });

  it("preserves version checks and patches only changed fields", async () => {
    await mountForm("authors", record("authors"));
    await name("نام تازه");
    await submit();

    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.save).toHaveBeenCalledWith(
      "authors",
      { display_name: "نام تازه", version: 4 },
      id,
    );
  });

  it("does not save an unchanged record", async () => {
    await mountForm("authors", record("authors"));
    await submit();

    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("removes the avatar relation only when the author is saved", async () => {
    await mountForm("authors", record("authors"));

    await click(host.querySelector<HTMLButtonElement>('button[aria-label="حذف تصویر نویسنده"]')!);

    expect(mocks.save).not.toHaveBeenCalled();
    await submit();

    expect(mocks.save).toHaveBeenCalledWith("authors", { avatar_media_id: null, version: 4 }, id);
  });

  it("rejects an unsupported image type", async () => {
    await mountForm();
    await chooseImage("application/pdf");

    expect(host.querySelector('[role="alert"]')?.textContent).toContain("فرمت تصویر نویسنده");

    expect(host.querySelector("img")).toBeNull();
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("blocks duplicate submit and navigation during upload", async () => {
    let complete!: (value: { id: string }) => void;

    mocks.upload.mockImplementation(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
    );

    await mountForm();
    await name("نویسنده");
    await chooseImage();
    await submit();
    await submit();

    expect(mocks.upload).toHaveBeenCalledTimes(1);

    expect(
      host.querySelector<HTMLButtonElement>('button[aria-label^="بازگشت به فهرست"]')!.disabled,
    ).toBe(true);

    expect(host.querySelector<HTMLInputElement>('input[type="file"]')!.disabled).toBe(true);

    await act(async () => complete({ id: mediaId }));
    expect(mocks.save).toHaveBeenCalledTimes(1);
  });
});
