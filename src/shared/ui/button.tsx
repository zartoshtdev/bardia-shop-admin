import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/shared/lib/utils/cn";
import { Spinner } from "@/shared/ui/spinner";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps =
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    children: ReactNode;
  };

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-brand bg-brand text-white hover:border-brand-hover hover:bg-brand-hover",

  secondary:
    "border-border bg-surface text-ink hover:bg-brand-soft",

  ghost:
    "border-transparent bg-transparent text-ink hover:bg-brand-soft",

  danger:
    "border-danger bg-danger text-white hover:bg-red-800",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-11 px-3 text-sm",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-6 text-base",
};

export function Button({
  type = "button",
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className,
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      {...props}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2",
        "rounded-xl border font-semibold",
        "transition-colors duration-150",
        "focus-visible:outline-none",
        "focus-visible:ring-4 focus-visible:ring-brand/20",
        "disabled:cursor-not-allowed disabled:opacity-60",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
    >
      {loading && (
        <>
          <Spinner size="sm" decorative />

          <span className="sr-only">
            در حال پردازش
          </span>
        </>
      )}

      {children}
    </button>
  );
}