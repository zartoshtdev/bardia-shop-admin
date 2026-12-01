import type { z } from "zod";

import type {
  ownerLoginSchema,
  ownerLoginResponseSchema,
  ownerMeResponseSchema,
  ownerOtpRequestSchema,
  ownerOtpResponseSchema,
  ownerPasswordResponseSchema,
  ownerSetPasswordSchema,
} from "../schemas/owner-auth-schema";

export type OwnerLoginInput = z.input<typeof ownerLoginSchema>;

export type OwnerLoginPayload = z.output<typeof ownerLoginSchema>;

export type OwnerLoginResponse = z.output<
  typeof ownerLoginResponseSchema
>;

export type OwnerMeResponse = z.output<typeof ownerMeResponseSchema>;

export type OwnerOtpRequest = z.output<typeof ownerOtpRequestSchema>;

export type OwnerOtpResponse = z.output<typeof ownerOtpResponseSchema>;

export type OwnerSetPasswordPayload = z.output<
  typeof ownerSetPasswordSchema
>;

export type OwnerPasswordResponse = z.output<
  typeof ownerPasswordResponseSchema
>;

export type AuthenticatedOwner = {
  authenticated: true;
  role: "shared-admin";
};

export type OwnerLogoutResult = {
  logged_out: true;

  /**
   * true: backend confirmed logout or token was already invalid
   * false: local logout completed, backend result uncertain
   * null: no local session existed
   */
  server_revocation_confirmed: boolean | null;
};