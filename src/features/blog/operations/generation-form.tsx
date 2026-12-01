"use client";
import {
  clearGenerationForm,
  readGenerationForm,
  writeGenerationForm,
  storeGenerationImage,
  readGenerationImage,
} from "./generation-form-persistence";

import { isBrowserOffline } from "./generation-connectivity";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent as DurableMouseEvent,
} from "react";

import { GenerationCoverPicker } from "./generation-cover-picker";
import {
  explainGenerationCoverUploadError,
  uploadGenerationCover,
} from "./generation-cover-upload";

import { GenerationProductPicker } from "./generation-product-picker";

import { ReferenceSelect } from "../articles/reference-select";

import { generationRequest, type GenerationInput } from "./contracts";

const control =
  "mt-1 min-h-11 w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink";

const button = "rounded-xl border border-border px-4 py-2 text-sm disabled:opacity-50";

type Product = GenerationInput["selected_products"][number];

type Props = {
  disabled: boolean;
  onClear?: () => void;

  onSubmit: (value: GenerationInput) => void | Promise<void>;

  restore?: {
    version: number;
    input: GenerationInput;
  } | null;
};

export function GenerationForm({ disabled, onSubmit, restore, onClear }: Props) {
  const [topic, setTopic] = useState("");
  const [goal, setGoal] = useState<GenerationInput["goal"]>("educational");

  const [tone, setTone] = useState<GenerationInput["tone"]>("friendly");

  const [length, setLength] = useState<GenerationInput["length"]>("medium");

  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [audience, setAudience] = useState("");
  const [instructions, setInstructions] = useState("");
  const [keywords, setKeywords] = useState("");
  const [mustCover, setMustCover] = useState("");
  const [cover, setCover] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverStep, setCoverStep] = useState<"idle" | "uploading" | "submitting">("idle");
  const submitLock = useRef(false);

  const [products, setProducts] = useState<Product[]>([]);

  const [productId, setProductId] = useState("");

  const [displayType, setDisplayType] = useState<Product["display_type"]>("product_card");

  const [placement, setPlacement] = useState<Product["placement"]>("end");

  const [section, setSection] = useState("1");
  const [linkText, setLinkText] = useState("");
  const [error, setError] = useState("");

  // Keep form data after refresh, navigation and browser restart.
  const [durableReady, setDurableReady] = useState(false);
  const [durableWarning, setDurableWarning] = useState("");
  const durableFormRef = useRef<HTMLFormElement>(null);
  const durableFlushRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const saved = readGenerationForm();

    if (saved) {
      if (typeof saved.topic === "string") setTopic(saved.topic as typeof topic);
      if (typeof saved.goal === "string") setGoal(saved.goal as typeof goal);
      if (typeof saved.tone === "string") setTone(saved.tone as typeof tone);
      if (typeof saved.length === "string") setLength(saved.length as typeof length);
      if (typeof saved.author === "string") setAuthor(saved.author as typeof author);
      if (typeof saved.category === "string") setCategory(saved.category as typeof category);
      if (typeof saved.audience === "string") setAudience(saved.audience as typeof audience);
      if (typeof saved.instructions === "string")
        setInstructions(saved.instructions as typeof instructions);
      if (typeof saved.keywords === "string") setKeywords(saved.keywords as typeof keywords);
      if (typeof saved.mustCover === "string") setMustCover(saved.mustCover as typeof mustCover);
      if (typeof saved.cover === "string") setCover(saved.cover as typeof cover);
      if (Array.isArray(saved.products)) setProducts(saved.products as typeof products);
      if (typeof saved.productId === "string") setProductId(saved.productId as typeof productId);
      if (typeof saved.displayType === "string")
        setDisplayType(saved.displayType as typeof displayType);
      if (typeof saved.placement === "string") setPlacement(saved.placement as typeof placement);
      if (typeof saved.section === "string") setSection(saved.section as typeof section);
      if (typeof saved.linkText === "string") setLinkText(saved.linkText as typeof linkText);
    }

    setDurableReady(true);
  }, []);

  const durableSnapshot = {
    topic,
    goal,
    tone,
    length,
    author,
    category,
    audience,
    instructions,
    keywords,
    mustCover,
    cover,
    products,
    productId,
    displayType,
    placement,
    section,
    linkText,
  };

  const durableDefaults = {
    topic: "",
    goal: "educational",
    tone: "friendly",
    length: "medium",
    author: "",
    category: "",
    audience: "",
    instructions: "",
    keywords: "",
    mustCover: "",
    cover: "",
    products: [],
    productId: "",
    displayType: "product_card",
    placement: "end",
    section: "1",
    linkText: "",
  };

  function flushDurableForm() {
    const previous = readGenerationForm();

    if (!previous && JSON.stringify(durableSnapshot) === JSON.stringify(durableDefaults)) {
      return;
    }

    if (!writeGenerationForm(durableSnapshot)) {
      setDurableWarning(
        "ذخیره دائمی فرم در مرورگر ممکن نیست. " +
          "فضای ذخیره‌سازی یا تنظیمات مرورگر را بررسی کنید.",
      );
    } else {
      setDurableWarning("");
    }
  }

  durableFlushRef.current = flushDurableForm;

  useEffect(() => {
    if (!durableReady) return;

    durableFlushRef.current();
  }, [
    durableReady,
    topic,
    goal,
    tone,
    length,
    author,
    category,
    audience,
    instructions,
    keywords,
    mustCover,
    cover,
    products,
    productId,
    displayType,
    placement,
    section,
    linkText,
  ]);

  useEffect(() => {
    const flush = () => {
      if (durableReady) {
        durableFlushRef.current();
      }
    };

    window.addEventListener("pagehide", flush);

    const visibility = () => {
      if (document.visibilityState === "hidden") {
        flush();
      }
    };

    document.addEventListener("visibilitychange", visibility);

    return () => {
      window.removeEventListener("pagehide", flush);

      document.removeEventListener("visibilitychange", visibility);
    };
  }, [durableReady]);

  useEffect(() => {
    let disposed = false;

    const restoreFile = () => {
      if (!readGenerationForm()) return;

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return;
      }

      void readGenerationImage().then((file) => {
        if (disposed || !file || typeof DataTransfer === "undefined") {
          return;
        }

        const input = durableFormRef.current?.querySelector<HTMLInputElement>('input[type="file"]');

        if (!input || (input.files?.length ?? 0) > 0) {
          return;
        }

        const files = new DataTransfer();
        files.items.add(file);

        try {
          input.files = files.files;

          input.dispatchEvent(
            new Event("change", {
              bubbles: true,
            }),
          );
        } catch {
          // Some browsers forbid restoring native file inputs.
        }
      });
    };

    restoreFile();

    window.addEventListener("online", restoreFile);

    return () => {
      disposed = true;

      window.removeEventListener("online", restoreFile);
    };
  }, []);

  function rememberPendingImage(event: FormEvent<HTMLFormElement>) {
    const input = event.target;

    if (!(input instanceof HTMLInputElement) || input.type !== "file") {
      return;
    }

    if (!readGenerationForm()) {
      if (!writeGenerationForm(durableSnapshot)) {
        setDurableWarning(
          "ذخیره دائمی فرم در مرورگر ممکن نیست؛ " + "تنظیمات مرورگر را بررسی کنید.",
        );
      }
    }

    void storeGenerationImage(input.files?.[0] ?? null).then((ok) => {
      if (!ok) {
        setDurableWarning(
          "ذخیره تصویر انتخابی ممکن نیست. " +
            "پس از بازکردن مجدد صفحه، " +
            "ممکن است لازم باشد تصویر را دوباره انتخاب کنید.",
        );
      }
    });
  }

  function removePendingImageWhenRequested(event: DurableMouseEvent<HTMLFormElement>) {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const button = target.closest("button");

    const legend = button?.closest("fieldset")?.querySelector("legend")?.textContent ?? "";

    if (!legend.includes("تصویر شاخص")) {
      return;
    }

    if (/حذف|برداشتن|پاک|remove|delete/i.test(button?.textContent ?? "")) {
      void storeGenerationImage(null);
    }
  }

  async function clearDurableForm() {
    const imageCleared = await storeGenerationImage(null);

    if (!imageCleared && typeof indexedDB !== "undefined") {
      setDurableWarning(
        "پاک‌کردن تصویر ذخیره‌شده ممکن نیست. " + "دسترسی مرورگر به حافظه را بررسی کنید.",
      );
      return;
    }

    const cleared = clearGenerationForm();

    if (!cleared) {
      setDurableWarning(
        "پاک‌کردن داده‌های ذخیره‌شده ممکن نیست. " + "دسترسی مرورگر به حافظه را بررسی کنید.",
      );
      return;
    }

    setTopic("");
    setGoal("educational");
    setTone("friendly");
    setLength("medium");
    setAuthor("");
    setCategory("");
    setAudience("");
    setInstructions("");
    setKeywords("");
    setMustCover("");
    setCover("");
    setProducts([]);
    setProductId("");
    setDisplayType("product_card");
    setPlacement("end");
    setSection("1");
    setLinkText("");

    setError("");
    setDurableWarning("");

    onClear?.();
  }

  const [retryChecking, setRetryChecking] = useState(false);

  useEffect(() => {
    if (!retryChecking) return;

    const timer = window.setTimeout(() => setRetryChecking(false), 450);

    return () => window.clearTimeout(timer);
  }, [retryChecking]);

  useEffect(() => {
    if (readGenerationForm()) return;
    if (!restore) {
      return;
    }

    const input = restore.input;
    setCoverFile(null);

    setTopic(input.topic);
    setGoal(input.goal);
    setTone(input.tone);
    setLength(input.length);
    setAuthor(input.author_id);
    setCategory(input.category_id);

    setAudience(input.audience ?? "");
    setInstructions(input.instructions ?? "");
    setKeywords(input.keywords.join("\n"));

    setMustCover((input.must_cover ?? []).join("\n"));

    setCover(input.cover_media_id ?? "");

    setProducts(input.selected_products);

    setError("");
  }, [restore]);

  function addProduct() {
    if (
      !productId ||
      products.some((item) => item.product_id === productId) ||
      products.length >= 10
    ) {
      setError("محصول باید انتخاب‌شده، یکتا و تعداد محصولات حداکثر ۱۰ باشد.");
      return;
    }

    const candidate: Product = {
      product_id: productId,
      display_type: displayType,
      placement,

      ...(placement === "after_section"
        ? {
            section_number: Number(section),
          }
        : {}),

      ...(displayType === "text_link" && linkText.trim()
        ? {
            link_text: linkText.trim(),
          }
        : {}),
    };

    setProducts((items) => [...items, candidate]);

    setProductId("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBrowserOffline()) {
      setError(
        "اتصال اینترنت قطع است. " + "تا زمان اتصال مجدد، درخواست و تصویر شاخص ارسال نمی‌شود.",
      );
      return;
    }

    if (disabled || submitLock.current) return;

    if (error) {
      setRetryChecking(true);
    }

    const missingFields = [
      !topic.trim() ? "موضوع مقاله" : null,
      !author ? "نویسنده" : null,
      !category ? "دسته‌بندی" : null,
    ].filter((field): field is string => field !== null);

    if (missingFields.length > 0) {
      setError("برای درخواست تولید، فیلدهای اجباری را پر کنید.");
      return;
    }

    const lines = (value: string) =>
      value
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);

    const parsed = generationRequest.safeParse({
      topic,
      goal,
      tone,
      length,
      author_id: author,
      category_id: category,
      language: "fa-IR",
      audience,
      instructions,
      keywords: lines(keywords),
      must_cover: lines(mustCover),
      selected_products: products,
      cover_media_id: cover || null,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];

      setError(
        `ورودی نامعتبر: ${issue.path.join(".") || "فرم"}؛ لطفاً فیلدهای الزامی را کامل کنید.`,
      );

      return;
    }

    submitLock.current = true;
    setError("");

    try {
      let input = parsed.data;

      if (coverFile) {
        setCoverStep("uploading");

        try {
          const mediaId = await uploadGenerationCover(coverFile);

          setCover(mediaId);
          setCoverFile(null);

          input = {
            ...input,
            cover_media_id: mediaId,
          };
        } catch (cause) {
          setError(explainGenerationCoverUploadError(cause));

          return;
        }
      }

      setCoverStep("submitting");

      await onSubmit(input);
    } catch {
      setError(
        "ارسال درخواست تولید مقاله ناموفق بود؛ " +
          "وضعیت درخواست را پیش از تلاش دوباره بررسی کنید.",
      );
    } finally {
      submitLock.current = false;
      setCoverStep("idle");
    }
  }

  return (
    <form
      ref={durableFormRef}
      onChangeCapture={rememberPendingImage}
      onClickCapture={removePendingImageWhenRequested}
      onSubmit={submit}
      className="space-y-4 rounded-2xl border border-border bg-surface p-5"
      aria-label="فرم تولید مقاله با هوش مصنوعی"
      noValidate
    >
      <h2 className="text-lg font-bold">تولید پیش‌نویس با هوش مصنوعی</h2>

      <p className="text-sm text-muted">
        خروجی فقط پیش‌نویس است؛ انتشار پس از بازبینی و تأیید دستی انجام می‌شود.
      </p>

      <label className="block text-sm">
        موضوع مقاله *
        <input
          className={control}
          value={topic}
          required
          maxLength={200}
          disabled={disabled}
          onChange={(e) => setTopic(e.target.value)}
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          هدف
          <select
            className={control}
            value={goal}
            disabled={disabled}
            onChange={(e) => setGoal(e.target.value as GenerationInput["goal"])}
          >
            <option value="educational">آموزشی</option>
            <option value="buying_guide">راهنمای خرید</option>
            <option value="comparison">مقایسه</option>
          </select>
        </label>

        <label className="block text-sm">
          لحن
          <select
            className={control}
            value={tone}
            disabled={disabled}
            onChange={(e) => setTone(e.target.value as GenerationInput["tone"])}
          >
            <option value="friendly">دوستانه</option>
            <option value="formal">رسمی</option>
            <option value="expert">تخصصی</option>
          </select>
        </label>

        <label className="block text-sm">
          طول
          <select
            className={control}
            value={length}
            disabled={disabled}
            onChange={(e) => setLength(e.target.value as GenerationInput["length"])}
          >
            <option value="short">کوتاه</option>
            <option value="medium">متوسط</option>
            <option value="long">بلند</option>
          </select>
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ReferenceSelect
          singleInput
          kind="authors"
          label="نویسنده فعال *"
          value={author}
          disabled={disabled}
          onChange={setAuthor}
        />

        <ReferenceSelect
          singleInput
          kind="categories"
          label="دسته‌بندی فعال *"
          value={category}
          disabled={disabled}
          onChange={setCategory}
        />
      </div>

      <label className="block text-sm">
        مخاطب (اختیاری)
        <input
          className={control}
          value={audience}
          maxLength={500}
          disabled={disabled}
          onChange={(e) => setAudience(e.target.value)}
        />
      </label>

      <label className="block text-sm">
        کلیدواژه‌ها (هر خط یک مورد، حداکثر ۲۰)
        <textarea
          className={control}
          rows={3}
          value={keywords}
          disabled={disabled}
          onChange={(e) => setKeywords(e.target.value)}
        />
      </label>

      <label className="block text-sm">
        موارد ضروری (هر خط یک مورد، حداکثر ۲۰)
        <textarea
          className={control}
          rows={3}
          value={mustCover}
          disabled={disabled}
          onChange={(e) => setMustCover(e.target.value)}
        />
      </label>

      <label className="block text-sm">
        دستورهای تکمیلی (اختیاری)
        <textarea
          className={control}
          rows={3}
          maxLength={3000}
          value={instructions}
          disabled={disabled}
          onChange={(e) => setInstructions(e.target.value)}
        />
      </label>

      <fieldset className="space-y-3 rounded-xl border border-border p-3" disabled={disabled}>
        <legend className="px-2 text-sm font-semibold">محصولات مرتبط (اختیاری)</legend>

        <GenerationProductPicker value={productId} disabled={disabled} onChange={setProductId} />

        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-sm">
            نوع نمایش
            <select
              className={control}
              value={displayType}
              onChange={(e) => setDisplayType(e.target.value as Product["display_type"])}
            >
              <option value="product_card">کارت محصول</option>
              <option value="text_link">لینک متنی</option>
            </select>
          </label>

          <label className="text-sm">
            جایگاه
            <select
              className={control}
              value={placement}
              onChange={(e) => setPlacement(e.target.value as Product["placement"])}
            >
              <option value="end">پایان</option>
              <option value="middle">میانه</option>
              <option value="after_section">پس از بخش مشخص</option>
            </select>
          </label>

          {placement === "after_section" && (
            <label className="text-sm">
              شماره بخش
              <input
                type="number"
                min={1}
                max={50}
                className={control}
                value={section}
                onChange={(e) => setSection(e.target.value)}
              />
            </label>
          )}

          {displayType === "text_link" && (
            <label className="text-sm">
              متن لینک
              <input
                maxLength={200}
                className={control}
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
              />
            </label>
          )}
        </div>

        <button
          type="button"
          className={button}
          disabled={!productId || disabled}
          onClick={addProduct}
        >
          افزودن محصول به درخواست
        </button>

        <ul className="space-y-1 text-xs" aria-label="محصولات انتخاب‌شده">
          {products.map((item) => (
            <li
              key={item.product_id}
              className="flex items-center justify-between gap-2 rounded-lg bg-canvas p-2"
              dir="ltr"
            >
              <span className="break-all">
                {item.product_id} — {item.display_type} / {item.placement}
              </span>

              <button
                type="button"
                className="text-red-700"
                onClick={() =>
                  setProducts((xs) => xs.filter((x) => x.product_id !== item.product_id))
                }
              >
                حذف
              </button>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset className="space-y-2" disabled={disabled}>
        <legend className="text-sm font-semibold">تصویر شاخص (اختیاری)</legend>

        <GenerationCoverPicker
          file={coverFile}
          mediaId={cover}
          disabled={disabled || coverStep !== "idle"}
          onSelect={(file) => {
            setCoverFile(file);
            setCover("");
            setError("");
          }}
          onRemove={() => {
            setCoverFile(null);
            setCover("");
            setError("");
          }}
        />

        {coverStep === "uploading" && (
          <p role="status" className="text-sm text-brand">
            در حال بررسی و آپلود تصویر شاخص... تولید مقاله پس از موفقیت آپلود آغاز می‌شود.
          </p>
        )}

        {coverStep === "submitting" && (
          <p role="status" className="text-sm text-brand">
            در حال ثبت درخواست تولید مقاله...
          </p>
        )}
      </fieldset>

      {error && (
        <div role="alert" className="flex items-start gap-2 text-sm leading-7 text-red-700">
          {retryChecking && (
            <span
              aria-hidden="true"
              className="mt-1 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-red-200 border-t-red-700"
            />
          )}
          <span>{error}</span>
        </div>
      )}

      <button
        disabled={disabled || coverStep !== "idle"}
        type="submit"
        className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        درخواست تولید پیش‌نویس
      </button>
      <button
        type="button"
        disabled={disabled || !onClear}
        onClick={() => {
          void clearDurableForm();
        }}
        className="
          min-h-11 rounded-xl border
          border-border px-4 py-2
          text-sm text-red-700
          disabled:opacity-50
        "
      >
        پاک‌کردن فرم
      </button>
      {durableWarning && (
        <p role="status" className="text-sm font-semibold text-red-700">
          {durableWarning}
        </p>
      )}
    </form>
  );
}
