import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils/cn";

export type FieldProps = {
  id: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
};

export function Field({
  id,
  label,
  description,
  error,
  required = false,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label
        htmlFor={id}
        className="text-sm font-medium text-ink"
      >
        {label}

        {required && (
          <span
            aria-hidden="true"
            className="ms-1 text-danger"
          >
            *
          </span>
        )}
      </label>

      {children}

      {description && (
        <p
          id={`${id}-description`}
          className="text-xs leading-6 text-muted"
        >
          {description}
        </p>
      )}

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs leading-6 text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}