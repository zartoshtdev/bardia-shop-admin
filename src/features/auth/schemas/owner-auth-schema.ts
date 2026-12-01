import { z } from "zod";

import { toAsciiDigits } from "@/shared/lib/i18n/digits";
import { normalizeOwnerPhone } from "../shared/lib/normalize-phone";

export const ownerPurposeSchema = z.enum([
  "owner-init",
  "owner-password",
]);

export const ownerPhoneSchema = z
  .string()
  .transform(normalizeOwnerPhone)
  .pipe(
    z.string().regex(/^09\d{9}$/, {
      message: "شماره موبایل معتبر نیست.",
    }),
  );

export const ownerPasswordValueSchema = z
  .string()
  .min(15, "رمز عبور باید حداقل ۱۵ کاراکتر باشد.")
  .max(128, "رمز عبور نباید بیشتر از ۱۲۸ کاراکتر باشد.");

export const ownerOtpCodeSchema = z
  .string()
  .transform((value) => toAsciiDigits(value.trim()))
  .pipe(
    z.string().regex(/^\d{6}$/, {
      message: "کد تأیید باید شش رقم باشد.",
    }),
  );

export const ownerLoginSchema = z
  .object({
    phone: ownerPhoneSchema,
    password: ownerPasswordValueSchema,
  })
  .strict();

export const ownerOtpRequestSchema = z
  .object({
    purpose: ownerPurposeSchema,
  })
  .strict();

export const ownerSetPasswordSchema = z
  .object({
    purpose: ownerPurposeSchema,
    challenge_id: z.string().uuid(),
    code: ownerOtpCodeSchema,
    password: ownerPasswordValueSchema,
  })
  .strict();

/**
 * Frontend-only form schema.
 *
 * confirm_password must never be sent to NestJS.
 */
export const ownerPasswordFormSchema = z
  .object({
    code: ownerOtpCodeSchema,
    password: ownerPasswordValueSchema,
    confirm_password: z.string().min(1, {
      message: "تکرار رمز عبور را وارد کنید.",
    }),
  })
  .superRefine((values, context) => {
    if (values.password !== values.confirm_password) {
      context.addIssue({
        code: "custom",
        path: ["confirm_password"],
        message: "تکرار رمز عبور مطابقت ندارد.",
      });
    }
  });

/**
 * Backend response contracts.
 */
export const ownerLoginResponseSchema = z.object({
  access_token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  token_type: z.literal("Bearer"),
  expires_in: z.number().int().positive(),
});

export const ownerMeResponseSchema = z.object({
  role: z.literal("shared-admin"),
});

export const ownerOtpResponseSchema = z.object({
  challenge_id: z.string().uuid(),
  expires_in: z.number().int().positive(),
  resend_after: z.number().int().nonnegative(),
});

export const ownerPasswordResponseSchema = z.object({
  changed: z.literal(true),
  login_required: z.literal(true),
});

export const ownerLogoutResponseSchema = z.object({
  logged_out: z.literal(true),
});