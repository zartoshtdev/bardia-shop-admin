"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { clearWorkspaceNavigation } from "@/features/admin-shell/shared/lib/workspace-navigation";
import { clearWorkspaceDraftSession } from "@/features/admin-shell/shared/lib/workspace-draft-store";
import { ApiError } from "@/shared/lib/api/api-error";

import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { ownerPasswordFormSchema } from "../schemas/owner-auth-schema";

import { useOwnerOtpRequest, useOwnerSetPassword } from "../hooks/use-owner-auth";

import { getOwnerAuthErrorMessage } from "../shared/lib/auth-error-message";

import { OtpCodeField } from "./otp-code-field";
import { PasswordField } from "./password-field";

type Purpose = "owner-init" | "owner-password";

type PasswordFormInput = z.input<typeof ownerPasswordFormSchema>;

type PasswordFormOutput = z.output<typeof ownerPasswordFormSchema>;

type ChallengeState = {
  id: string;
  expiresAt: number;
  resendAt: number;
};

type OwnerPasswordFlowProps = {
  purpose: Purpose;
};

function formatRemaining(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function OwnerPasswordFlow({ purpose }: OwnerPasswordFlowProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const otpRequest = useOwnerOtpRequest();
  const passwordRequest = useOwnerSetPassword();

  const [challenge, setChallenge] = useState<ChallengeState | null>(null);

  const [now, setNow] = useState(() => Date.now());

  const form = useForm<PasswordFormInput, unknown, PasswordFormOutput>({
    resolver: zodResolver(ownerPasswordFormSchema),
    defaultValues: {
      code: "",
      password: "",
      confirm_password: "",
    },
  });

  useEffect(() => {
    if (!challenge) {
      return;
    }

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [challenge]);

  const expiresRemaining = challenge
    ? Math.max(0, Math.ceil((challenge.expiresAt - now) / 1000))
    : 0;

  const resendRemaining = challenge ? Math.max(0, Math.ceil((challenge.resendAt - now) / 1000)) : 0;

  const isExpired = Boolean(challenge && expiresRemaining === 0);

  const isStateConflict =
    passwordRequest.error instanceof ApiError && passwordRequest.error.status === 403;

  const isOutcomeUncertain =
    passwordRequest.error instanceof ApiError &&
    (passwordRequest.error.code === "NETWORK_ERROR" || passwordRequest.error.code === "TIMEOUT");

  const title = purpose === "owner-init" ? "تنظیم رمز اولیه مدیر" : "بازیابی رمز عبور";

  async function requestCode() {
    if (otpRequest.isPending) {
      return;
    }

    if (challenge && resendRemaining > 0) {
      return;
    }

    try {
      const result = await otpRequest.mutateAsync({
        purpose,
      });

      const timestamp = Date.now();

      // Replace the challenge only after the new request succeeds.
      setChallenge({
        id: result.challenge_id,
        expiresAt: timestamp + result.expires_in * 1000,
        resendAt: timestamp + result.resend_after * 1000,
      });

      setNow(timestamp);

      // Never combine the previous OTP with a new challenge.
      form.reset({
        code: "",
        password: "",
        confirm_password: "",
      });

      passwordRequest.reset();
    } catch {
      // On failure, preserve the previous challenge.
    }
  }

  async function submitNewPassword(values: PasswordFormOutput) {
    if (!challenge || Date.now() >= challenge.expiresAt) {
      return;
    }

    if (passwordRequest.isPending) {
      return;
    }

    if (isStateConflict || isOutcomeUncertain) {
      return;
    }

    try {
      await passwordRequest.mutateAsync({
        purpose,
        challenge_id: challenge.id,
        code: values.code,
        password: values.password,
      });

      form.reset({
        code: "",
        password: "",
        confirm_password: "",
      });

      setChallenge(null);

      // Password change revokes all administrator sessions.
      queryClient.clear();
      clearWorkspaceNavigation();
      clearWorkspaceDraftSession();

      toast.success("رمز عبور ثبت شد. اکنون با رمز جدید وارد شوید.");

      router.replace("/login");
      router.refresh();
    } catch {
      // Errors are handled by the UI below.
    }
  }

  const otpError = otpRequest.error ? getOwnerAuthErrorMessage(otpRequest.error, "otp") : null;

  const passwordError = passwordRequest.error
    ? getOwnerAuthErrorMessage(passwordRequest.error, "password")
    : null;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink">{title}</h1>

        <p className="mt-2 text-sm leading-7 text-muted">
          {challenge
            ? "کد پیامکی و رمز عبور جدید را وارد کنید."
            : "برای دریافت کد تأیید، دکمه زیر را انتخاب کنید."}
        </p>
      </div>

      {!challenge ? (
        <div className="space-y-5">
          <Alert variant="info">کد تأیید به شماره موبایل ثبت‌شده مدیر ارسال می‌شود.</Alert>

          {otpError && <Alert variant="danger">{otpError}</Alert>}

          <Button
            type="button"
            className="w-full"
            loading={otpRequest.isPending}
            onClick={requestCode}
          >
            ارسال کد تأیید
          </Button>

          <Link
            href="/login"
            className="block text-center text-sm font-medium text-brand hover:underline"
          >
            بازگشت به ورود
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          <Alert variant="info">کد تأیید به شماره ثبت‌شده مدیر ارسال شده است.</Alert>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3 text-sm">
            <span className="text-muted">اعتبار کد</span>

            <span
              dir="ltr"
              className={isExpired ? "font-semibold text-danger" : "font-semibold text-ink"}
            >
              {formatRemaining(expiresRemaining)}
            </span>
          </div>

          {isExpired && (
            <Alert variant="warning">
              اعتبار این کد تمام شده است. برای دریافت کد جدید از گزینه ارسال مجدد استفاده کنید.
            </Alert>
          )}

          {passwordError && <Alert variant="danger">{passwordError}</Alert>}

          {otpError && <Alert variant="danger">{otpError}</Alert>}

          {isOutcomeUncertain && (
            <Alert variant="warning">
              نتیجه درخواست تغییر رمز مشخص نیست. برای جلوگیری از تکرار ناخواسته عملیات، ابتدا ورود
              با رمز جدید را امتحان کنید.
              <Link href="/login" className="ms-1 font-semibold underline">
                رفتن به صفحه ورود
              </Link>
            </Alert>
          )}

          <form noValidate onSubmit={form.handleSubmit(submitNewPassword)} className="space-y-5">
            <Controller
              name="code"
              control={form.control}
              render={({ field }) => (
                <OtpCodeField
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={
                    passwordRequest.isPending || isExpired || isStateConflict || isOutcomeUncertain
                  }
                  error={form.formState.errors.code?.message}
                />
              )}
            />

            <PasswordField
              id="owner-new-password"
              label="رمز عبور جدید"
              autoComplete="new-password"
              required
              disabled={
                passwordRequest.isPending || isExpired || isStateConflict || isOutcomeUncertain
              }
              error={form.formState.errors.password?.message}
              {...form.register("password")}
            />

            <PasswordField
              id="owner-confirm-password"
              label="تکرار رمز عبور"
              autoComplete="new-password"
              required
              disabled={
                passwordRequest.isPending || isExpired || isStateConflict || isOutcomeUncertain
              }
              error={form.formState.errors.confirm_password?.message}
              {...form.register("confirm_password")}
            />

            <p className="text-xs leading-6 text-muted">
              رمز عبور باید بین ۱۵ تا ۱۲۸ کاراکتر باشد.
            </p>

            <Button
              type="submit"
              className="w-full"
              loading={passwordRequest.isPending}
              disabled={isExpired || isStateConflict || isOutcomeUncertain}
            >
              ثبت رمز جدید
            </Button>
          </form>

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            loading={otpRequest.isPending}
            disabled={resendRemaining > 0}
            onClick={requestCode}
          >
            {resendRemaining > 0
              ? `ارسال مجدد تا ${formatRemaining(resendRemaining)}`
              : "ارسال مجدد کد تأیید"}
          </Button>

          <Link
            href="/login"
            className="block text-center text-sm font-medium text-brand hover:underline"
          >
            بازگشت به ورود
          </Link>
        </div>
      )}
    </div>
  );
}
