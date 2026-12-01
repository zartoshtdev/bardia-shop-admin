import { z } from "zod";

export const attributeIdSchema = z.uuid();

export const attributeKindSchema = z.enum([
  "text",
  "number",
  "boolean",
  "select",
  "multiselect",
]);

const attributeKeySchema = z
  .string()
  .regex(
    /^[a-z][a-z0-9_]{0,49}$/,
    "کلید فنی ویژگی معتبر نیست.",
  );

const attributeLabelSchema = z
  .string()
  .trim()
  .min(1, "عنوان ویژگی الزامی است.")
  .max(100, "عنوان ویژگی نباید بیشتر از ۱۰۰ کاراکتر باشد.");

const attributeChoiceSchema = z
  .string()
  .trim()
  .min(1, "گزینه ویژگی نمی‌تواند خالی باشد.")
  .max(200, "طول هر گزینه نباید بیشتر از ۲۰۰ کاراکتر باشد.");

const attributePositionSchema = z
  .number()
  .int("ترتیب نمایش باید عدد صحیح باشد.")
  .min(0, "ترتیب نمایش نمی‌تواند منفی باشد.")
  .max(10_000, "ترتیب نمایش نباید بیشتر از ۱۰۰۰۰ باشد.");

export const attributeDefinitionSchema = z.strictObject({
  id: attributeIdSchema,
  category_id: z.uuid(),
  key: z.string(),
  label: z.string(),
  kind: attributeKindSchema,
  choices: z.array(z.string()),
  unit: z.string().nullable(),
  required: z.boolean(),
  filterable: z.boolean(),
  is_variant: z.boolean(),
  active: z.boolean(),
  position: attributePositionSchema,
});

export const attributeListSchema = z.array(
  attributeDefinitionSchema,
);

export const attributeInputSchema = z
  .strictObject({
    category_id: z.uuid(),

    key: attributeKeySchema,

    label: attributeLabelSchema,

    kind: attributeKindSchema,

    choices: z
      .array(attributeChoiceSchema)
      .max(100, "حداکثر ۱۰۰ گزینه مجاز است."),

    unit: z
      .string()
      .trim()
      .min(1, "واحد نباید خالی باشد.")
      .max(30, "طول واحد نباید بیشتر از ۳۰ کاراکتر باشد.")
      .nullable(),

    required: z.boolean(),

    filterable: z.boolean(),

    is_variant: z.boolean(),

    active: z.boolean(),

    position: attributePositionSchema,
  })
  .superRefine((data, context) => {
    const isChoiceKind =
      data.kind === "select" ||
      data.kind === "multiselect";

    if (isChoiceKind && data.choices.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["choices"],
        message: "برای این نوع ویژگی، حداقل یک گزینه لازم است.",
      });
    }

    /*
     * The backend accepts some non-selection payloads
     * with choices. Our UI uses the canonical empty array
     * for non-selection kinds.
     */
    if (!isChoiceKind && data.choices.length > 0) {
      context.addIssue({
        code: "custom",
        path: ["choices"],
        message:
          "برای ویژگی غیرانتخابی، فهرست گزینه‌ها باید خالی باشد.",
      });
    }

    if (
      new Set(data.choices).size !== data.choices.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["choices"],
        message: "گزینه‌های تکراری مجاز نیستند.",
      });
    }

    if (
      data.is_variant &&
      data.kind === "multiselect"
    ) {
      context.addIssue({
        code: "custom",
        path: ["kind"],
        message:
          "ویژگی تنوع نمی‌تواند از نوع چندانتخابی باشد.",
      });
    }
  });

export type AttributeDefinition = z.infer<
  typeof attributeDefinitionSchema
>;

export type AttributeInput = z.infer<
  typeof attributeInputSchema
>;

export type AttributeKind = z.infer<
  typeof attributeKindSchema
>;