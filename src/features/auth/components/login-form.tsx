"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { clearWorkspaceNavigation } from "@/features/admin-shell/shared/lib/workspace-navigation";
import { clearWorkspaceDraftSession } from "@/features/admin-shell/shared/lib/workspace-draft-store";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import { ownerLoginSchema } from "../schemas/owner-auth-schema";

import type { OwnerLoginInput, OwnerLoginPayload } from "../types/owner-auth";

import { useOwnerLogin } from "../hooks/use-owner-auth";

import { getOwnerAuthErrorMessage } from "../shared/lib/auth-error-message";

type LoginFormProps = {
  /** False when the store has turned the owner's SMS codes off. */
  passwordRecovery: boolean;
};

export function LoginForm({ passwordRecovery }: LoginFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const login = useOwnerLogin();

  const form = useForm<OwnerLoginInput, unknown, OwnerLoginPayload>({
    resolver: zodResolver(ownerLoginSchema),
    defaultValues: {
      phone: "",
      password: "",
    },
  });

  async function handleLogin(values: OwnerLoginPayload) {
    try {
      await login.mutateAsync(values);

      // Never retain the password after successful login.
      form.reset({
        phone: "",
        password: "",
      });

      // Discard cached data from any previous administrator session.
      queryClient.clear();
      clearWorkspaceNavigation();
      clearWorkspaceDraftSession();

      router.replace("/dashboard");
      router.refresh();
    } catch {
      // React Query exposes the error through login.error.
    }
  }

  const errorMessage = login.error ? getOwnerAuthErrorMessage(login.error, "login") : null;

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-ink">ورود به پنل مدیریت</h1>

        <p className="mt-2 text-sm leading-7 text-muted">
          شماره موبایل ثبت‌شده مدیر و رمز عبور را وارد کنید.
        </p>
      </div>

      <form noValidate onSubmit={form.handleSubmit(handleLogin)} className="space-y-5">
        {errorMessage && <Alert variant="danger">{errorMessage}</Alert>}

        <TextField
          id="owner-login-phone"
          label="شماره موبایل"
          type="tel"
          dir="ltr"
          inputMode="tel"
          autoComplete="username"
          placeholder="09123456789"
          required
          disabled={login.isPending}
          error={form.formState.errors.phone?.message}
          {...form.register("phone")}
        />

        <PasswordFieldForLogin
          disabled={login.isPending}
          register={form.register("password")}
          error={form.formState.errors.password?.message}
        />

        {passwordRecovery ? (
          <div className="flex justify-end">
            <Link
              href="/recover-password"
              className="text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand"
            >
              رمز عبور را فراموش کرده‌اید؟
            </Link>
          </div>
        ) : (
          <p className="text-sm leading-7 text-muted">
            اگر رمز عبور را فراموش کرده‌اید، پشتیبانی فنی رمز تازه صادر می‌کند.
          </p>
        )}

        <Button
          type="submit"
          loading={login.isPending}
          disabled={form.formState.isSubmitting}
          className="w-full"
        >
          ورود به پنل
        </Button>
      </form>
    </div>
  );
}

import { PasswordField } from "./password-field";
import type { UseFormRegisterReturn } from "react-hook-form";

function PasswordFieldForLogin({
  register,
  error,
  disabled,
}: {
  register: UseFormRegisterReturn;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <PasswordField
      id="owner-login-password"
      label="رمز عبور"
      autoComplete="current-password"
      required
      disabled={disabled}
      error={error}
      {...register}
    />
  );
}
