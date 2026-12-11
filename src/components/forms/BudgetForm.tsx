"use client";

import { FieldLabel, inputClass } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { inr } from "@/lib/format";
import { type FieldErrors, validateBudgetForm } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { useEffect, useState, type ReactNode } from "react";

export type BudgetFormValues = {
  name: string;
  category: string;
  limit: number;
};

const DEFAULT_CATEGORIES = ["Revenue", "Payroll", "Marketing", "Operations", "Software", "Transfer", "Travel"];

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

function formatLimitDisplay(value: string) {
  const raw = digitsOnly(value);
  if (!raw) return "";
  return new Intl.NumberFormat("en-IN").format(Number(raw));
}

function BudgetField({
  label,
  children,
  error,
  hint,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  hint?: string;
}) {
  const showError = Boolean(error?.trim());
  return (
    <div className="block space-y-2">
      <FieldLabel label={label} className="tracking-[0.04em]" />
      {children}
      {showError ? <p className="text-xs text-rose-600">{error}</p> : null}
      {!showError && hint ? <p className="text-xs leading-relaxed text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function BudgetForm({
  initial,
  categories = DEFAULT_CATEGORIES,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<BudgetFormValues>;
  categories?: string[];
  submitLabel: string;
  onSubmit: (values: BudgetFormValues) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? categories[0] ?? "Operations");
  const [limit, setLimit] = useState(() => formatLimitDisplay(String(initial?.limit ?? 50000)));
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    setName(initial?.name ?? "");
    setCategory(initial?.category ?? categories[0] ?? "Operations");
    setLimit(formatLimitDisplay(String(initial?.limit ?? 50000)));
    setErrors({});
  }, [initial?.name, initial?.category, initial?.limit, categories]);

  const nextLimit = Number(digitsOnly(limit));
  const limitPreview = Number.isFinite(nextLimit) && nextLimit > 0 ? inr(nextLimit) : null;
  const limitInvalid = Boolean(errors.limit?.trim());

  return (
    <form
      className="flex flex-col"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const values = { name: name.trim(), category, limit: nextLimit };
        const nextErrors = validateBudgetForm(values);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;
        onSubmit(values);
      }}
    >
      <div className="space-y-5">
        <BudgetField label="Name" error={errors.name}>
          <input
            className={inputClass(errors.name)}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) setErrors((current) => ({ ...current, name: "" }));
            }}
            placeholder="e.g. Team payroll"
            aria-invalid={Boolean(errors.name)}
          />
        </BudgetField>

        <BudgetField label="Category" error={errors.category}>
          <Select value={category} onChange={setCategory} options={categories} />
        </BudgetField>

        <BudgetField
          label="Monthly limit"
          error={errors.limit}
          hint={limitPreview ? `Caps spend at ${limitPreview} per month` : "Enter a positive amount"}
        >
          <div
            className={cn(
              "flex h-11 w-full overflow-hidden rounded-xl border bg-white transition",
              "focus-within:ring-4",
              limitInvalid
                ? "border-rose-400 focus-within:border-rose-400 focus-within:ring-rose-100"
                : "border-line focus-within:border-teal focus-within:ring-teal/15",
            )}
          >
            <span
              className="flex shrink-0 items-center border-r border-line bg-mist/40 px-3.5 text-sm font-semibold text-slate-600"
              aria-hidden
            >
              ₹
            </span>
            <input
              className="h-full min-w-0 flex-1 border-0 bg-transparent px-3.5 text-sm text-ink outline-none tabular-nums placeholder:text-slate-400"
              inputMode="numeric"
              value={limit}
              onChange={(event) => {
                setLimit(formatLimitDisplay(event.target.value));
                if (errors.limit) setErrors((current) => ({ ...current, limit: "" }));
              }}
              onBlur={() => setLimit((current) => formatLimitDisplay(current))}
              placeholder="50,000"
              aria-invalid={limitInvalid}
            />
          </div>
        </BudgetField>
      </div>

      <div className="-mx-5 -mb-5 mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-mist/50 px-5 py-4 sm:-mx-6 sm:-mb-5 sm:px-6">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
