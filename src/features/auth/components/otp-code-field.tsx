"use client";

import { TextField } from "@/shared/ui/text-field";
import { toAsciiDigits } from "@/shared/lib/i18n/digits";

type OtpCodeFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  disabled?: boolean;
};

export function OtpCodeField({
  value,
  onChange,
  onBlur,
  error,
  disabled = false,
}: OtpCodeFieldProps) {
  function normalizeCode(input: string): string {
    return toAsciiDigits(input)
      .replace(/\D/g, "")
      .slice(0, 6);
  }

  return (
    <TextField
      id="owner-otp-code"
      label="کد شش‌رقمی تأیید"
      value={value}
      onChange={(event) => {
        onChange(normalizeCode(event.target.value));
      }}
      onBlur={onBlur}
      error={error}
      disabled={disabled}
      dir="ltr"
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]*"
      maxLength={6}
      className="text-center text-lg tracking-[0.35em]"
      placeholder="------"
      required
    />
  );
}