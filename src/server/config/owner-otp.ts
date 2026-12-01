import "server-only";

/**
 * Whether the owner may set or reset the password with a code sent by SMS.
 *
 * Mirrors the backend setting of the same name. When it is "false" the
 * backend refuses those requests, so the panel does not offer them.
 */
export function isOwnerOtpEnabled(): boolean {
  return process.env.OWNER_OTP_ENABLED !== "false";
}
