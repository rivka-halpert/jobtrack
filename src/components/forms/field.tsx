"use client";

import { useId, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/client";
import { translateFieldError } from "@/lib/i18n/errors";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  name: string;
  errors?: Record<string, string[]>;
  hint?: string;
  required?: boolean;
  className?: string;
  /** Render prop receives the props to spread on the control (id, name, aria-*). */
  children: (control: {
    id: string;
    name: string;
    "aria-invalid": boolean | undefined;
    "aria-describedby": string | undefined;
    required: boolean | undefined;
  }) => ReactNode;
}

export function Field({ label, name, errors, hint, required, className, children }: FieldProps) {
  const { t } = useI18n();
  const id = useId();
  const fieldErrors = errors?.[name];
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = fieldErrors?.length ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden className="text-destructive">
            *
          </span>
        ) : null}
      </Label>
      {children({
        id,
        name,
        "aria-invalid": fieldErrors?.length ? true : undefined,
        "aria-describedby": describedBy,
        required: required || undefined,
      })}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {fieldErrors?.length ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {fieldErrors.map((m) => translateFieldError(t, m)).join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
