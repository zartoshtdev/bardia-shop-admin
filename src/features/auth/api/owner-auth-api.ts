import { browserApi } from "@/shared/lib/api/browser-client";

import type {
  AuthenticatedOwner,
  OwnerLoginPayload,
  OwnerLogoutResult,
  OwnerOtpRequest,
  OwnerOtpResponse,
  OwnerPasswordResponse,
  OwnerSetPasswordPayload,
} from "../types/owner-auth";

/**
 * All authentication requests go through Next.js BFF.
 *
 * The browser never receives or sends the opaque
 * administrator Bearer token directly.
 */
export const ownerAuthApi = {
  login(
    credentials: OwnerLoginPayload,
  ): Promise<AuthenticatedOwner> {
    return browserApi("/api/auth/login", {
      method: "POST",
      json: credentials,
    });
  },

  requestOtp(
    payload: OwnerOtpRequest,
  ): Promise<OwnerOtpResponse> {
    return browserApi("/api/auth/otp", {
      method: "POST",
      json: payload,
    });
  },

  setPassword(
    payload: OwnerSetPasswordPayload,
  ): Promise<OwnerPasswordResponse> {
    return browserApi("/api/auth/password", {
      method: "POST",
      json: payload,
    });
  },

  logout(): Promise<OwnerLogoutResult> {
    return browserApi("/api/auth/logout", {
      method: "POST",
    });
  },

  getSession(): Promise<AuthenticatedOwner> {
    return browserApi("/api/auth/me");
  },
};