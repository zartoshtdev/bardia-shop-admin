import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils/cn";

export type AlertVariant =
  | "info"
  | "success"
  | "warning"
  | "danger";

export type AlertProps = {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
};

const variantClasses: Record<AlertVariant, string> = {
  info:
    "border-info bg-info-soft text-info",

  success:
    "border-success bg-success-soft text-success",

  warning:
    "border-warning bg-warning-soft text-warning",

  danger:
    "border-danger bg-danger-soft text-danger",
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: AlertProps) {
  return (
    <div
      role={variant === "danger" ? "alert" : undefined}
      className={cn(
        "rounded-xl border-s-4 px-4 py-3",
        "text-sm leading-7",
        variantClasses[variant],
        className,
      )}
    >
      {title && (
        <p className="mb-1 font-semibold">
          {title}
        </p>
      )}

      <div>{children}</div>
    </div>
  );
}