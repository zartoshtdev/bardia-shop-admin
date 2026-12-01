"use client";

/**
 * PRODUCT FORM | MAINTENANCE MAP
 *
 * This file coordinates product creation/editing; it must not grow into
 * a collection of new feature implementations. Implement future selectors,
 * image widgets, dialogs, and complex UI in small dedicated components.
 *
 * 01. Imports + shared types
 * 02. Error and category-label utilities
 * 03. Initial form/server state and derived data
 * 04. Effects: lookups, attributes, and unsaved-changes protection
 * 05. Form changes, gallery uploads, historical variants and versioning
 * 06. Submission, retry safety, and conflict handling
 * 07. Loading/error states and product form layout
 *
 * INVARIANTS:
 * - Category changes run through changeCategory (including confirmation).
 * - Only leaf category IDs may be submitted.
 * - A typed category/brand search never commits anything by itself.
 * - Media upload occurs on submit; successful uploaded IDs survive retries.
 * - The first media ID remains the primary image in each gallery.
 * - Historical variants and STALE_VERSION/unknown outcomes stay protected.
 * - Do not change API payloads or backend behavior for presentation work.
 *
 * NOTE: Section comments below document existing behavior, not a refactor.
 */

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { useRouter } from "next/navigation";
import Link from "next/link";

import { useProductCreateDraft } from "../hooks/use-product-create-draft";
import { clearProductCreateDraft } from "@/features/admin-shell/shared/lib/workspace-draft-store";
import { useUnsavedNavigation } from "@/features/admin-shell/hooks/use-unsaved-navigation";
import { getWorkspaceLocation } from "@/features/admin-shell/shared/lib/workspace-navigation";
import { ApiError } from "@/shared/lib/api/api-error";
import { browserApi } from "@/shared/lib/api/browser-client";

import { getBrands } from "@/features/brands/api/brands-api";
import { getEffectiveCategoryAttributes } from "@/features/attributes/api/attributes-api";

import { createProduct, getProduct, updateProduct } from "../api/products-api";
import { uploadProductImage } from "../api/media-api";

import type { ProductCreateInput, ProductDetail } from "../schemas/product-schema";

import type { ValidatedProductUpdateInput } from "../schemas/product-write-schema";

import {
  createInitialProductForm,
  createProductFormFromDetail,
  createVariantFromDetail,
  mapProductFormToCreateInput,
  mapProductFormToUpdateInput,
  ProductFormValidationError,
  type ProductAttributeDefinition,
  type ProductFormValues,
  type ProductGalleryImage,
} from "../shared/lib/product-form-mapper";

import { ProductDeletePanel } from "./product-delete-panel";

import type {
  NamedBrand,
  CategoryOption,
  LoadingState,
  AttributesState,
} from "../types/product-form-types";

import { categoriesSchema } from "../schemas/product-form-lookups-schema";

import {
  ImageUploadFailure,
  getErrorMessage,
  isUnauthorized,
  isOutcomeUncertain,
} from "../lib/product-form-errors";

import { getCategoryLabel } from "../lib/product-form-categories";

import { ProductFormHeader } from "./product-form-parts/product-form-header";

import { ProductFormConflictReview } from "./product-form-parts/product-form-conflict-review";

import { ProductFormBaseFields } from "./product-form-parts/product-form-base-fields";

import { ProductFormAttributes } from "./product-form-parts/product-form-attributes";

import { ProductFormVariantSections } from "./product-form-parts/product-form-variant-sections";

import { ProductFormGallery } from "./product-form-parts/product-form-gallery";

import { ProductFormSubmitFeedback } from "./product-form-parts/product-form-submit-feedback";

type Props = {
  initialProduct?: ProductDetail;
};

/* ===================== 03. FORM STATE AND DERIVED DATA ===================== */

export function ProductForm({ initialProduct }: Props) {
  const router = useRouter();

  const isEditing = initialProduct !== undefined;

  const [form, setForm] = useState<ProductFormValues>(() =>
    initialProduct ? createProductFormFromDetail(initialProduct) : createInitialProductForm(),
  );

  const [currentDetail, setCurrentDetail] = useState<ProductDetail | null>(initialProduct ?? null);

  const [latestFromServer, setLatestFromServer] = useState<ProductDetail | null>(null);

  const [stale, setStale] = useState(false);

  const [deleteResult, setDeleteResult] = useState<"deleted" | "archived" | null>(null);

  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [brands, setBrands] = useState<NamedBrand[]>([]);

  const [attributeDefinitions, setAttributeDefinitions] = useState<ProductAttributeDefinition[]>(
    [],
  );

  const [loadingState, setLoadingState] = useState<LoadingState>("loading");

  const [loadingError, setLoadingError] = useState<string | null>(null);

  const [attributesState, setAttributesState] = useState<AttributesState>("idle");

  const [attributesError, setAttributesError] = useState<string | null>(null);

  const [reloadVersion, setReloadVersion] = useState(0);

  const [attributesReload, setAttributesReload] = useState(0);

  const [submitting, setSubmitting] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const [outcomeUnknown, setOutcomeUnknown] = useState(false);

  const [saved, setSaved] = useState(false);

  const [dirty, setDirty] = useState(false);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { draftReady, draftWarning } = useProductCreateDraft(
    isEditing,
    form,
    setForm,
    dirty,
    setDirty,
    saved,
  );

  const unsavedNavigation = useUnsavedNavigation(
    isEditing && dirty && !saved && deleteResult === null,
  );

  const submittingRef = useRef(false);

  // Cache the category lookup once; avoids rebuilding the same map
  // for every leaf when the catalog contains thousands of categories.
  const leafCategories = useMemo(() => {
    const byId = new Map<string, CategoryOption>(
      categories.map((category) => [category.id, category]),
    );

    const parentIds = new Set(
      categories.map((item) => item.parent_id).filter((id): id is string => id !== null),
    );

    return categories
      .filter((item) => !parentIds.has(item.id))
      .map((item) => ({
        ...item,
        label: getCategoryLabel(item, byId),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "fa"));
  }, [categories]);

  // Convert brand names to the shared search selector's display options.
  const brandSelectOptions = useMemo(
    () => brands.map((brand) => ({ id: brand.id, label: brand.name })),
    [brands],
  );

  const productDefinitions = useMemo(
    () => attributeDefinitions.filter((item) => item.active && !item.is_variant),
    [attributeDefinitions],
  );

  /*
   * Historical variants are not submitted
   * automatically in every PUT.
   */
  const excludedVariants = useMemo(() => {
    if (!currentDetail) {
      return [];
    }

    const includedIds = new Set(
      form.variants.flatMap((variant) => (variant.id ? [variant.id] : [])),
    );

    return currentDetail.variants.filter((variant) => !includedIds.has(variant.id));
  }, [currentDetail, form.variants]);

  const locked = submitting || saved || outcomeUnknown || stale || deleteResult !== null;

  /* ===================== 04. DATA-LOADING EFFECTS ===================== */

  /*
   * Load categories and brands.
   */
  useEffect(() => {
    let active = true;

    setLoadingState("loading");

    void Promise.all([browserApi<unknown>("/api/admin/categories"), getBrands()]).then(
      ([categoryResponse, brandResponse]) => {
        if (!active) {
          return;
        }

        const parsed = categoriesSchema.safeParse(categoryResponse);

        if (!parsed.success) {
          setLoadingError("ساختار دسته‌بندی‌ها معتبر نیست.");

          setLoadingState("error");
          return;
        }

        setCategories(parsed.data);

        setBrands(
          brandResponse.map((brand) => ({
            id: brand.id,
            name: brand.name,
          })),
        );

        setLoadingError(null);
        setLoadingState("ready");
      },
      (error: unknown) => {
        if (!active) {
          return;
        }

        if (isUnauthorized(error)) {
          window.location.replace("/login");
          return;
        }

        setLoadingError(getErrorMessage(error));

        setLoadingState("error");
      },
    );

    return () => {
      active = false;
    };
  }, [reloadVersion]);

  /*
   * Load effective attributes.
   */
  useEffect(() => {
    const categoryId = form.category_id;

    if (!categoryId) {
      setAttributeDefinitions([]);
      setAttributesState("idle");
      setAttributesError(null);
      return;
    }

    let active = true;

    setAttributesState("loading");
    setAttributesError(null);
    setAttributeDefinitions([]);

    void getEffectiveCategoryAttributes(categoryId).then(
      (definitions) => {
        if (!active) {
          return;
        }

        setAttributeDefinitions(definitions.filter((item) => item.active));

        setAttributesState("ready");
      },
      (error: unknown) => {
        if (!active) {
          return;
        }

        if (isUnauthorized(error)) {
          window.location.replace("/login");
          return;
        }

        setAttributesError(getErrorMessage(error));

        setAttributesState("error");
      },
    );

    return () => {
      active = false;
    };
  }, [form.category_id, attributesReload]);

  /*
   * Warn about unsaved changes.
   */
  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirty || !isEditing || saved || deleteResult !== null) {
        return;
      }

      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [dirty, isEditing, saved, deleteResult]);

  /* ===================== 05. FORM CHANGE HANDLERS ===================== */

  function updateForm(changes: Partial<ProductFormValues>) {
    setForm((current) => ({
      ...current,
      ...changes,
    }));

    setDirty(true);
    setSubmitError(null);
    setSuccessMessage(null);
  }

  function changeCategory(categoryId: string) {
    // Re-selecting the current ID must not clear attributes or variants.
    if (categoryId === form.category_id) return;

    if (
      isEditing &&
      categoryId !== form.category_id &&
      !window.confirm(
        "تغییر دسته‌بندی، ویژگی‌ها و گزینه‌های تنوع فعلی را پاک می‌کند. ادامه می‌دهید؟",
      )
    ) {
      return;
    }

    setForm((current) => ({
      ...current,
      category_id: categoryId,
      attributes: {},
      variants: current.variants.map((variant) => ({
        ...variant,
        options: {},
      })),
    }));

    setAttributeDefinitions([]);
    setDirty(true);
    setSubmitError(null);
    setSuccessMessage(null);
  }

  function returnToList() {
    if (submitting) {
      return;
    }

    // Returning from product creation restores the
    // previous product filters and pagination.
    // Existing product edit/detail behavior is unchanged.
    const destination = isEditing
      ? "/products"
      : (getWorkspaceLocation("/products") ?? "/products");

    unsavedNavigation.requestNavigation(destination);
  }

  /* ===================== 05b. GALLERY UPLOAD AND RETRY STATE ===================== */

  /*
   * Preserve uploaded media IDs for retry.
   */
  function patchUploadedImage(
    clientKey: string,
    changes: Partial<Extract<ProductGalleryImage, { kind: "local" }>>,
  ) {
    function patch(image: ProductGalleryImage): ProductGalleryImage {
      if (image.kind !== "local" || image.clientKey !== clientKey) {
        return image;
      }

      return {
        ...image,
        ...changes,
      };
    }

    setForm((current) => ({
      ...current,

      images: current.images.map(patch),

      variants: current.variants.map((variant) => ({
        ...variant,
        images: variant.images.map(patch),
      })),
    }));
  }

  async function resolveGalleryIds(images: ProductGalleryImage[]): Promise<string[]> {
    const ids: string[] = [];

    for (let index = 0; index < images.length; index++) {
      const image = images[index];

      if (image.kind === "stored") {
        ids.push(image.id);
        continue;
      }

      if (image.uploadedId) {
        ids.push(image.uploadedId);
        continue;
      }

      setUploadMessage(`در حال آپلود تصویر ${index + 1} از ${images.length}...`);

      patchUploadedImage(image.clientKey, {
        uploadStatus: "uploading",
        error: null,
      });

      try {
        const result = await uploadProductImage(image.file);

        ids.push(result.id);

        patchUploadedImage(image.clientKey, {
          uploadedId: result.id,
          uploadStatus: "uploaded",
          error: null,
        });
      } catch (error) {
        patchUploadedImage(image.clientKey, {
          uploadStatus: "error",
          error: "آپلود ناموفق بود؛ دوباره ذخیره کنید.",
        });

        if (isUnauthorized(error)) {
          throw error;
        }

        const message = error instanceof Error ? error.message : "خطای ناشناخته";

        throw new ImageUploadFailure(`آپلود «${image.file.name}» ناموفق بود. ${message}`);
      }
    }

    if (new Set(ids).size !== ids.length) {
      throw new ImageUploadFailure("در گالری تصاویر تکراری وجود دارد.");
    }

    return ids;
  }

  /* ===================== 05c. HISTORICAL VARIANT RESTORATION ===================== */

  /*
   * Restore an excluded existing variant.
   */
  function restoreVariant(variantId: string) {
    if (!currentDetail || locked) {
      return;
    }

    if (form.variants.length >= 64) {
      setSubmitError("حداکثر ۶۴ تنوع را می‌توان در یک درخواست ذخیره کرد.");
      return;
    }

    const existing = currentDetail.variants.find((item) => item.id === variantId);

    if (!existing) {
      return;
    }

    const restored = createVariantFromDetail(existing);

    restored.active = true;

    updateForm({
      variants: [...form.variants, restored],
    });
  }

  /* ===================== 05d. VERSION-CONFLICT RECOVERY ===================== */

  /*
   * Fetch the latest server version
   * without overwriting the user's form.
   */
  async function loadLatestVersion() {
    if (!initialProduct) {
      return;
    }

    try {
      const latest = await getProduct(initialProduct.id);

      setLatestFromServer(latest);
    } catch (error) {
      if (isUnauthorized(error)) {
        window.location.replace("/login");
        return;
      }

      setSubmitError("دریافت نسخه جدید ناموفق بود. دوباره تلاش کنید.");
    }
  }

  function adoptLatestVersion() {
    if (!latestFromServer) {
      return;
    }

    if (
      !window.confirm(
        "فرم فعلی با آخرین اطلاعات سرور جایگزین شود؟ تغییرات ذخیره‌نشده از بین خواهند رفت.",
      )
    ) {
      return;
    }

    setCurrentDetail(latestFromServer);

    setForm(createProductFormFromDetail(latestFromServer));

    setLatestFromServer(null);
    setStale(false);
    setOutcomeUnknown(false);
    setDirty(false);
    setSubmitError(null);
    setSuccessMessage(null);
  }

  /* ===================== 06. VALIDATION AND SUBMISSION ===================== */

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      submittingRef.current ||
      locked ||
      loadingState !== "ready" ||
      (!isEditing && !draftReady)
    ) {
      return;
    }

    // Do not report a successful update when
    // the existing product has not been edited.
    if (isEditing && !dirty) {
      setSubmitError(null);
      setSuccessMessage("تغییری اعمال نشده است.");
      return;
    }

    if (!form.category_id) {
      setSubmitError("دسته‌بندی را انتخاب کنید.");
      return;
    }

    if (!leafCategories.some((item) => item.id === form.category_id)) {
      setSubmitError("فقط دسته‌بندی بدون زیرشاخه مجاز است.");
      return;
    }

    if (attributesState !== "ready") {
      setSubmitError("دریافت ویژگی‌های دسته‌بندی هنوز کامل نشده است.");
      return;
    }

    let createInput: ProductCreateInput | null = null;

    let updateInput: ValidatedProductUpdateInput | null = null;

    try {
      if (isEditing && currentDetail) {
        updateInput = mapProductFormToUpdateInput(
          form,
          attributeDefinitions,
          currentDetail.version,
          currentDetail.category_id,
        );
      } else {
        createInput = mapProductFormToCreateInput(form, attributeDefinitions);
      }
    } catch (error) {
      setSubmitError(
        error instanceof ProductFormValidationError ? error.message : "اطلاعات فرم معتبر نیست.",
      );
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setSubmitError(null);
    setSuccessMessage(null);
    setUploadMessage(null);

    let productRequestStarted = false;

    try {
      const productImageIds = await resolveGalleryIds(form.images);

      const variantImageIds: string[][] = [];

      for (const variant of form.variants) {
        variantImageIds.push(await resolveGalleryIds(variant.images));
      }

      setUploadMessage(isEditing ? "در حال ذخیره تغییرات..." : "در حال ثبت محصول...");

      let product: ProductDetail;

      if (isEditing && initialProduct && updateInput) {
        const finalPayload: ValidatedProductUpdateInput = {
          ...updateInput,
          images: productImageIds,

          variants: updateInput.variants.map((variant, index) => ({
            ...variant,
            images: variantImageIds[index] ?? [],
          })),
        };

        productRequestStarted = true;

        product = await updateProduct(initialProduct.id, finalPayload);
      } else if (createInput) {
        const finalPayload: ProductCreateInput = {
          ...createInput,
          images: productImageIds,

          variants: createInput.variants.map((variant, index) => ({
            ...variant,
            images: variantImageIds[index] ?? [],
          })),
        };

        productRequestStarted = true;

        product = await createProduct(finalPayload);
      } else {
        throw new ProductFormValidationError("اطلاعات فرم کامل نیست.");
      }

      setUploadMessage(null);
      setDirty(false);

      if (isEditing) {
        setCurrentDetail(product);

        setForm(createProductFormFromDetail(product));

        setStale(false);
        setLatestFromServer(null);

        setSuccessMessage("تغییرات محصول با موفقیت ذخیره شدند.");
      } else {
        await clearProductCreateDraft();
        setSaved(true);

        router.replace(`/products?q=${encodeURIComponent(product.name)}`);
      }
    } catch (error) {
      setUploadMessage(null);

      if (error instanceof ImageUploadFailure) {
        setSubmitError(error.message);
        return;
      }

      if (isUnauthorized(error)) {
        window.location.replace("/login");
        return;
      }

      if (!productRequestStarted) {
        setSubmitError(error instanceof Error ? error.message : "آپلود تصاویر ناموفق بود.");
        return;
      }

      if (
        isEditing &&
        initialProduct &&
        error instanceof ApiError &&
        error.status === 409 &&
        error.code === "STALE_VERSION"
      ) {
        setStale(true);

        setSubmitError(
          "نسخه محصول تغییر کرده است. اطلاعات فرم شما حفظ شده‌اند و ذخیره مجدد تا بررسی نسخه جدید متوقف است.",
        );

        await loadLatestVersion();
        return;
      }

      if (isOutcomeUncertain(error)) {
        setOutcomeUnknown(true);

        setSubmitError(
          isEditing
            ? "نتیجه ذخیره مشخص نیست. قبل از تکرار، نسخه جدید محصول را بررسی کنید."
            : "نتیجه ایجاد محصول مشخص نیست. ممکن است محصول ساخته شده باشد؛ ابتدا فهرست را با SKU بررسی کنید.",
        );
      } else {
        setSubmitError(getErrorMessage(error));
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  /* ===================== 07. EARLY RETURN SCREENS ===================== */

  if (!draftReady) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-border bg-surface p-8 text-center text-muted"
      >
        در حال بازیابی پیش‌نویس محصول...
      </div>
    );
  }

  if (loadingState === "loading") {
    return (
      <div
        role="status"
        className="rounded-2xl border border-border bg-surface p-10 text-center text-muted"
      >
        در حال دریافت دسته‌بندی‌ها و برندها...
      </div>
    );
  }

  if (loadingState === "error") {
    return (
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
        <p role="alert" className="text-red-700">
          {loadingError}
        </p>

        <button
          type="button"
          onClick={() => setReloadVersion((value) => value + 1)}
          className="min-h-11 rounded-xl bg-brand px-5 text-white"
        >
          تلاش مجدد
        </button>
      </div>
    );
  }

  if (deleteResult !== null) {
    return (
      <section className="space-y-5 rounded-2xl border border-border bg-surface p-8">
        <h1 className="text-xl font-bold text-ink">
          {deleteResult === "deleted" ? "محصول حذف شد" : "محصول آرشیو شد"}
        </h1>

        <p className="text-sm text-muted">نتیجه عملیات از پاسخ سرور دریافت شد.</p>

        <Link
          href="/products"
          className="inline-flex min-h-11 items-center rounded-xl bg-brand px-5 text-white"
        >
          بازگشت به محصولات
        </Link>
      </section>
    );
  }

  /* ===================== 07b. PRODUCT CREATE/EDIT FORM ===================== */

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-6" noValidate>
        <ProductFormHeader
          isEditing={isEditing}
          currentDetail={currentDetail}
          submitting={submitting}
          returnToList={returnToList}
        />

        {draftWarning && !isEditing && (
          <p
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
          >
            ذخیره محلی پیش‌نویس در این مرورگر ممکن نشد. پیش از خروج یا رفرش، وضعیت حافظه مرورگر را
            بررسی کنید.
          </p>
        )}

        <ProductFormConflictReview
          stale={stale}
          currentDetail={currentDetail}
          latestFromServer={latestFromServer}
          loadLatestVersion={loadLatestVersion}
          adoptLatestVersion={adoptLatestVersion}
        />
        <fieldset disabled={locked} className="min-w-0 space-y-6 disabled:opacity-70">
          <ProductFormBaseFields
            form={form}
            leafCategories={leafCategories}
            brandSelectOptions={brandSelectOptions}
            locked={locked}
            isEditing={isEditing}
            updateForm={updateForm}
            changeCategory={changeCategory}
          />

          <ProductFormAttributes
            form={form}
            attributesState={attributesState}
            attributesError={attributesError}
            setAttributesReload={setAttributesReload}
            productDefinitions={productDefinitions}
            locked={locked}
            updateForm={updateForm}
          />

          <ProductFormVariantSections
            form={form}
            attributeDefinitions={attributeDefinitions}
            attributesState={attributesState}
            locked={locked}
            isEditing={isEditing}
            currentDetail={currentDetail}
            excludedVariants={excludedVariants}
            restoreVariant={restoreVariant}
            updateForm={updateForm}
          />

          <ProductFormGallery form={form} locked={locked} updateForm={updateForm} />
        </fieldset>
        <ProductFormSubmitFeedback
          uploadMessage={uploadMessage}
          submitError={submitError}
          successMessage={successMessage}
          locked={locked}
          attributesState={attributesState}
          submitting={submitting}
          isEditing={isEditing}
        />
      </form>

      {/* Delete/archive remains isolated from create/update submission. */}
      {isEditing &&
        currentDetail &&
        currentDetail.status !== "archived" &&
        deleteResult === null && (
          <ProductDeletePanel
            productId={currentDetail.id}
            productName={currentDetail.name}
            disabled={submitting || stale || outcomeUnknown}
            hasUnsavedChanges={dirty}
            onSuccess={(result) => {
              setDeleteResult(result);
              setDirty(false);
            }}
          />
        )}

      {unsavedNavigation.dialog}
    </div>
  );
}
