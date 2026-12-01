import type { Metadata } from "next";
import { connection } from "next/server";

import { LoginForm } from "@/features/auth/components/login-form";
import { isOwnerOtpEnabled } from "@/server/config/owner-otp";

export const metadata: Metadata = {
  title: "ورود مدیر | پنل مدیریت",
};

export default async function LoginPage() {
  // The setting belongs to the running server, not to the build.
  await connection();

  return <LoginForm passwordRecovery={isOwnerOtpEnabled()} />;
}
