"use client";

import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
} from "react";

import { cn } from "@/shared/lib/utils/cn";
import { Field } from "@/shared/ui/field";

type NativeInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "size"
>;

export type TextFieldProps = NativeInputProps & {
  label: string;
  description?: string;
  error?: string;
  containerClassName?: string;
};

export const TextField = forwardRef<
  HTMLInputElement,
  TextFieldProps
>(function TextField(
  {
    id: providedId,
    label,
    description,
    error,
    required,
    disabled,
    className,
    containerClassName,
    "aria-describedby": externalDescribedBy,
    ...inputProps
  },
  ref,
) {
  const generatedId = useId();
  const id = providedId ?? generatedId;

  const describedBy =
    [
      externalDescribedBy,
      description ? `${id}-description` : null,
      error ? `${id}-error` : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <Field
      id={id}
      label={label}
      description={description}
      error={error}
      required={required}
      className={containerClassName}
    >
      <input
        {...inputProps}
        ref={ref}
        id={id}
        required={required}
        disabled={disabled}
        aria-describedby={describedBy}
        aria-invalid={
          error
            ? true
            : inputProps["aria-invalid"]
        }
        className={cn(
          "w-full min-h-11 rounded-xl border",
          "bg-surface px-4 py-2.5",
          "text-sm text-ink",
          "placeholder:text-muted",
          "transition-colors duration-150",
          "outline-none",
          "focus:border-brand",
          "focus:ring-4 focus:ring-brand/10",
          "disabled:cursor-not-allowed",
          "disabled:bg-canvas disabled:opacity-70",
          error
            ? "border-danger"
            : "border-border",
          className,
        )}
      />
    </Field>
  );
});