import type {
  ProductAttributeValues,
  ProductCreateInput,
  ProductDetail,
  ProductStatus,
} from "../../schemas/product-schema";

import {
  productCreateInputSchema,
  productUpdateInputSchema,
  type ValidatedProductUpdateInput,
} from "../../schemas/product-write-schema";

export type ProductAttributeDefinition = {
  key: string;
  label: string;
  kind:
    | "text"
    | "number"
    | "boolean"
    | "select"
    | "multiselect";
  choices: string[];
  required: boolean;
  active: boolean;
  is_variant: boolean;
};

export type ProductGalleryImage =
  | {
      kind: "stored";
      clientKey: string;
      id: string;
    }
  | {
      kind: "local";
      clientKey: string;
      file: File;
      previewUrl: string;
      uploadedId: string | null;
      uploadStatus:
        | "pending"
        | "uploading"
        | "uploaded"
        | "error";
      error: string | null;
    };

export type ProductVariantFormRow = {
  clientKey: string;

  id?: string;

  sku: string;

  price_toman: string;

  discount_price_toman: string;

  discount_start: string;

  discount_end: string;

  originalDiscount?: {
    start: string | null;
    end: string | null;
  };

  low_stock_threshold: string;

  active: boolean;

  options: ProductAttributeValues;

  images: ProductGalleryImage[];
};

export type ProductFormValues = {
  name: string;
  description: string;
  category_id: string;
  brand_id: string | null;
  status: ProductStatus;
  attributes: ProductAttributeValues;
  images: ProductGalleryImage[];
  variants: ProductVariantFormRow[];
};

export class ProductFormValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductFormValidationError";
  }
}

const MONEY_PATTERN = /^(0|[1-9][0-9]{0,11})$/;

const INTEGER_PATTERN = /^(0|[1-9][0-9]*)$/;

function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);

    if (code >= 0x06f0 && code <= 0x06f9) {
      return String(code - 0x06f0);
    }

    return String(code - 0x0660);
  });
}

function normalizeNumericInput(
  value: string,
): string {
  return normalizeDigits(value)
    .replace(/[\s,،٬]/g, "")
    .trim();
}

function normalizeMoney(
  value: string,
  label: string,
): string {
  const normalized =
    normalizeNumericInput(value);

  if (!MONEY_PATTERN.test(normalized)) {
    throw new ProductFormValidationError(
      `${label} باید یک عدد صحیح نامنفی و حداکثر ۱۲ رقمی باشد.`,
    );
  }

  return normalized;
}

function normalizeThreshold(
  value: string,
): number | null {
  const normalized =
    normalizeNumericInput(value);

  if (!normalized) {
    return null;
  }

  if (!INTEGER_PATTERN.test(normalized)) {
    throw new ProductFormValidationError(
      "آستانه موجودی باید عدد صحیح نامنفی باشد.",
    );
  }

  const numberValue = Number(normalized);

  if (
    !Number.isSafeInteger(numberValue) ||
    numberValue > 1_000_000
  ) {
    throw new ProductFormValidationError(
      "آستانه موجودی باید بین صفر و یک میلیون باشد.",
    );
  }

  return numberValue;
}

function normalizeSku(value: string): string {
  return normalizeDigits(
    value.normalize("NFKC"),
  )
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200d]/g, " ")
    .trim()
    .toLowerCase();
}

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return true;
}

function validateAttributeValue(
  definition: ProductAttributeDefinition,
  value: unknown,
): void {
  switch (definition.kind) {
    case "text":
      if (
        typeof value !== "string" ||
        value.length > 2000
      ) {
        throw new ProductFormValidationError(
          `ویژگی «${definition.label}» معتبر نیست.`,
        );
      }
      return;

    case "number":
      if (
        typeof value !== "number" ||
        !Number.isFinite(value)
      ) {
        throw new ProductFormValidationError(
          `ویژگی «${definition.label}» باید عدد باشد.`,
        );
      }
      return;

    case "boolean":
      if (typeof value !== "boolean") {
        throw new ProductFormValidationError(
          `ویژگی «${definition.label}» باید بله یا خیر باشد.`,
        );
      }
      return;

    case "select":
      if (
        typeof value !== "string" ||
        !definition.choices.includes(value)
      ) {
        throw new ProductFormValidationError(
          `گزینه ویژگی «${definition.label}» معتبر نیست.`,
        );
      }
      return;

    case "multiselect":
      if (
        !Array.isArray(value) ||
        value.length > 50 ||
        new Set(value).size !== value.length ||
        !value.every(
          (item) =>
            typeof item === "string" &&
            definition.choices.includes(item),
        )
      ) {
        throw new ProductFormValidationError(
          `گزینه‌های «${definition.label}» معتبر نیستند.`,
        );
      }
      return;
  }
}

function prepareAttributes(
  values: ProductAttributeValues,
  definitions: ProductAttributeDefinition[],
  requireMandatory: boolean,
): ProductAttributeValues {
  const result: ProductAttributeValues = {};

  for (const definition of definitions) {
    if (!definition.active) {
      continue;
    }

    const value = values[definition.key];

    if (!hasValue(value)) {
      if (
        requireMandatory &&
        definition.required
      ) {
        throw new ProductFormValidationError(
          `ویژگی «${definition.label}» برای انتشار الزامی است.`,
        );
      }

      continue;
    }

    validateAttributeValue(
      definition,
      value,
    );

    result[definition.key] = value;
  }

  return result;
}

function optionsSignature(
  options: ProductAttributeValues,
): string {
  return JSON.stringify(
    Object.keys(options)
      .sort()
      .map((key) => [
        key,
        options[key],
      ]),
  );
}

/*
 * Tehran currently uses UTC+03:30.
 * datetime-local itself has no timezone.
 */
function tehranDateTimeToIso(
  value: string,
  label: string,
): string {
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(
      value,
    )
  ) {
    throw new ProductFormValidationError(
      `${label} معتبر نیست.`,
    );
  }

  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const hour = Number(value.slice(11, 13));
  const minute = Number(value.slice(14, 16));

  const date = new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      hour,
      minute,
    ),
  );

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day ||
    date.getUTCHours() !== hour ||
    date.getUTCMinutes() !== minute
  ) {
    throw new ProductFormValidationError(
      `${label} معتبر نیست.`,
    );
  }

  return `${value}:00+03:30`;
}

export function isoToTehranLocal(
  value: string | null,
): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "";
  }

  const parts = new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: "Asia/Tehran",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    },
  ).formatToParts(date);

  const get = (type: string) =>
    parts.find(
      (part) => part.type === type,
    )?.value ?? "";

  return [
    get("year"),
    "-",
    get("month"),
    "-",
    get("day"),
    "T",
    get("hour"),
    ":",
    get("minute"),
  ].join("");
}

function mapDiscount(
  variant: ProductVariantFormRow,
  basePrice: string,
  index: number,
) {
  const price =
    normalizeNumericInput(
      variant.discount_price_toman,
    );

  const start =
    variant.discount_start.trim();

  const end =
    variant.discount_end.trim();

  if (!price && !start && !end) {
    return {
      discount_price_toman: null,
      discount_start: null,
      discount_end: null,
    };
  }

  if (!price || !start || !end) {
    throw new ProductFormValidationError(
      `هر سه فیلد تخفیف تنوع ${index} باید کامل باشند.`,
    );
  }

  const discount = normalizeMoney(
    price,
    `قیمت تخفیف تنوع ${index}`,
  );

  if (BigInt(discount) >= BigInt(basePrice)) {
    throw new ProductFormValidationError(
      `تخفیف تنوع ${index} باید از قیمت پایه کمتر باشد.`,
    );
  }

  /*
   * Preserve original timestamps when
   * the user has not changed them.
   */
  const original =
    variant.originalDiscount;

  const originalStartLocal =
    original
      ? isoToTehranLocal(original.start)
      : "";

  const originalEndLocal =
    original
      ? isoToTehranLocal(original.end)
      : "";

  const discount_start =
    original?.start &&
    start === originalStartLocal
      ? original.start
      : tehranDateTimeToIso(
          start,
          `شروع تخفیف تنوع ${index}`,
        );

  const discount_end =
    original?.end &&
    end === originalEndLocal
      ? original.end
      : tehranDateTimeToIso(
          end,
          `پایان تخفیف تنوع ${index}`,
        );

  if (
    Date.parse(discount_end) <=
    Date.parse(discount_start)
  ) {
    throw new ProductFormValidationError(
      `پایان تخفیف تنوع ${index} باید بعد از شروع آن باشد.`,
    );
  }

  return {
    discount_price_toman: discount,
    discount_start,
    discount_end,
  };
}

type VariantDetail =
  ProductDetail["variants"][number];

export function createVariantFromDetail(
  variant: VariantDetail,
): ProductVariantFormRow {
  return {
    clientKey: variant.id,
    id: variant.id,
    sku: variant.sku,
    price_toman: variant.price_toman,
    discount_price_toman:
      variant.discount_price_toman ?? "",
    discount_start: isoToTehranLocal(
      variant.discount_start,
    ),
    discount_end: isoToTehranLocal(
      variant.discount_end,
    ),
    originalDiscount: {
      start: variant.discount_start,
      end: variant.discount_end,
    },
    low_stock_threshold:
      variant.low_stock_threshold === null
        ? ""
        : String(
            variant.low_stock_threshold,
          ),
    active: variant.active,
    options: { ...variant.options },
    images: variant.images.map((id) => ({
      kind: "stored",
      clientKey: id,
      id,
    })),
  };
}

export function createProductFormFromDetail(
  product: ProductDetail,
): ProductFormValues {
  return {
    name: product.name,
    description: product.description,
    category_id: product.category_id,
    brand_id: product.brand_id,
    status: product.status,
    attributes: {
      ...product.attributes,
    },
    images: product.images.map((id) => ({
      kind: "stored",
      clientKey: id,
      id,
    })),

    /*
     * Inactive historical variants are
     * managed separately in edit mode.
     */
    variants: product.variants
      .filter((variant) => variant.active)
      .map(createVariantFromDetail),
  };
}

export function createEmptyVariant(
  clientKey: string,
): ProductVariantFormRow {
  return {
    clientKey,
    sku: "",
    price_toman: "",
    discount_price_toman: "",
    discount_start: "",
    discount_end: "",
    low_stock_threshold: "",
    active: true,
    options: {},
    images: [],
  };
}

export function createInitialProductForm():
  ProductFormValues {
  return {
    name: "",
    description: "",
    category_id: "",
    brand_id: null,
    status: "draft",
    attributes: {},
    images: [],
    variants: [
      createEmptyVariant("initial-variant"),
    ],
  };
}

export function mapProductFormToCreateInput(
  form: ProductFormValues,
  definitions: ProductAttributeDefinition[],
): ProductCreateInput {
  if (!form.category_id) {
    throw new ProductFormValidationError(
      "انتخاب دسته‌بندی الزامی است.",
    );
  }

  if (
    form.variants.length < 1 ||
    form.variants.length > 64
  ) {
    throw new ProductFormValidationError(
      "تعداد تنوع‌ها باید بین ۱ تا ۶۴ باشد.",
    );
  }

  const productDefinitions =
    definitions.filter(
      (item) =>
        item.active &&
        !item.is_variant,
    );

  const variantDefinitions =
    definitions.filter(
      (item) =>
        item.active &&
        item.is_variant,
    );

  const mandatory =
    form.status === "published";

  const attributes =
    prepareAttributes(
      form.attributes,
      productDefinitions,
      mandatory,
    );

  const skuSet = new Set<string>();
  const optionSet = new Set<string>();

  const variants = form.variants.map(
    (variant, index) => {
      const number = index + 1;

      const sku = variant.sku.trim();

      if (!sku) {
        throw new ProductFormValidationError(
          `SKU تنوع ${number} الزامی است.`,
        );
      }

      const normalizedSku =
        normalizeSku(sku);

      if (skuSet.has(normalizedSku)) {
        throw new ProductFormValidationError(
          `SKU تنوع ${number} تکراری است.`,
        );
      }

      skuSet.add(normalizedSku);

      const price = normalizeMoney(
        variant.price_toman,
        `قیمت تنوع ${number}`,
      );

      const options =
        prepareAttributes(
          variant.options,
          variantDefinitions,
          mandatory && variant.active,
        );

      if (variant.active) {
        const signature =
          optionsSignature(options);

        if (optionSet.has(signature)) {
          throw new ProductFormValidationError(
            "دو تنوع فعال نمی‌توانند گزینه‌های یکسان داشته باشند.",
          );
        }

        optionSet.add(signature);
      }

      return {
        sku,
        options,
        price_toman: price,
        ...mapDiscount(
          variant,
          price,
          number,
        ),
        images: [],
        active: variant.active,
        low_stock_threshold:
          normalizeThreshold(
            variant.low_stock_threshold,
          ),
      };
    },
  );

  if (
    !variants.some(
      (variant) => variant.active,
    )
  ) {
    throw new ProductFormValidationError(
      "حداقل یک تنوع فعال الزامی است.",
    );
  }

  const payload: ProductCreateInput = {
    name: form.name.trim(),
    description: form.description.trim(),
    category_id: form.category_id,
    brand_id: form.brand_id,
    status: form.status,
    attributes,
    images: [],
    variants,
  };

  const parsed =
    productCreateInputSchema.safeParse(
      payload,
    );

  if (!parsed.success) {
    throw new ProductFormValidationError(
      parsed.error.issues[0]?.message ??
        "اطلاعات محصول معتبر نیست.",
    );
  }

  return parsed.data;
}

export function mapProductFormToUpdateInput(
  form: ProductFormValues,
  definitions: ProductAttributeDefinition[],
  version: number,
  originalCategoryId: string,
): ValidatedProductUpdateInput {
  const created =
    mapProductFormToCreateInput(
      form,
      definitions,
    );

  const sameCategory =
    form.category_id === originalCategoryId;

  const payload = {
    ...created,
    version,

    /*
     * Preserve historical attribute values
     * when the category has not changed.
     */
    attributes: sameCategory
      ? {
          ...form.attributes,
          ...created.attributes,
        }
      : created.attributes,

    variants: created.variants.map(
      (variant, index) => {
        const formVariant =
          form.variants[index];

        return {
          ...variant,

          ...(formVariant.id
            ? { id: formVariant.id }
            : {}),

          options: sameCategory
            ? {
                ...formVariant.options,
                ...variant.options,
              }
            : variant.options,
        };
      },
    ),
  };

  const parsed =
    productUpdateInputSchema.safeParse(
      payload,
    );

  if (!parsed.success) {
    throw new ProductFormValidationError(
      parsed.error.issues[0]?.message ??
        "اطلاعات ویرایش محصول معتبر نیست.",
    );
  }

  return parsed.data;
}