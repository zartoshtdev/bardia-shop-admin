"use client";

import {
  forwardRef,
  useState,
} from "react";

import { Eye, EyeOff } from "lucide-react";

import {
  TextField,
  type TextFieldProps,
} from "@/shared/ui/text-field";

import { cn } from "@/shared/lib/utils/cn";

export type PasswordFieldProps = Omit<
  TextFieldProps,
  "type"
>;

export const PasswordField = forwardRef<
  HTMLInputElement,
  PasswordFieldProps
>(function PasswordField(
  {
    id,
    className,
    ...props
  },
  ref,
) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <TextField
        {...props}
        ref={ref}
        id={id}
        type={visible ? "text" : "password"}
        dir="ltr"
        className={cn("pr-16", className)}
      />

      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={
          visible
            ? "مخفی‌کردن رمز عبور"
            : "نمایش رمز عبور"
        }
        aria-pressed={visible}
        aria-controls={id}
        disabled={props.disabled}
        className="absolute top-8 right-2 flex size-11 items-center justify-center rounded-lg text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
      >
        {visible ? (
          <EyeOff size={19} aria-hidden="true" />
        ) : (
          <Eye size={19} aria-hidden="true" />
        )}
      </button>
    </div>
  );
});