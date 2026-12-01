import type { Metadata } from "next";
import { connection } from "next/server";

import { OwnerCodesOffNotice } from "@/features/auth/components/owner-codes-off-notice";
import { OwnerPasswordFlow } from "@/features/auth/components/owner-password-flow";
import { isOwnerOtpEnabled } from "@/server/config/owner-otp";

export const metadata: Metadata = {
  title: "بازیابی رمز عبور | پنل مدیریت",
};

export default async function RecoverPasswordPage() {
  // The setting belongs to the running server, not to the build.
  await connection();

  if (!isOwnerOtpEnabled()) {
    return <OwnerCodesOffNotice />;
  }

  return <OwnerPasswordFlow purpose="owner-password" />;
}
