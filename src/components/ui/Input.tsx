"use client";

import { FieldLabel } from "@/components/app/ui";
import { cn } from "@/lib/utils";
import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Input({
  className,
  label,
  error,
  hint,
  id,
  ...props
}: InputProps) {
  const inputId = id ?? props.name ?? label.toLowerCase().replace(/\s+/g, "-");
  const showError = Boolean(error?.trim());

  return (
    <label className="block space-y-1.5" htmlFor={inputId}>
      <FieldLabel label={label} className="text-[11px] text-slate-500" />
      <input
        id={inputId}
        className={cn(
          "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:ring-4",
          showError
            ? "border-rose-400 focus:border-rose-400 focus:ring-rose-100"
            : "border-line focus:border-teal focus:ring-teal/15",
          className,
        )}
        aria-invalid={showError}
        aria-describedby={showError ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        {...props}
      />
      {showError ? (
        <span id={`${inputId}-error`} className="block text-xs text-rose-600">
          {error}
        </span>
      ) : hint ? (
        <span id={`${inputId}-hint`} className="block text-xs text-slate-500">
          {hint}
        </span>
      ) : null}
    </label>
  );
}
