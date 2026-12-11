"use client";

import { dismissToast, useToasts, type ToastTone } from "@/lib/toast-store";
import { cn } from "@/lib/utils";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";

const toneStyles: Record<ToastTone, { wrap: string; icon: string }> = {
  success: {
    wrap: "border-emerald-200/80 bg-white",
    icon: "bg-emerald-50 text-emerald-700",
  },
  error: {
    wrap: "border-rose-200/80 bg-white",
    icon: "bg-rose-50 text-rose-700",
  },
  info: {
    wrap: "border-sky-200/80 bg-white",
    icon: "bg-sky-50 text-sky-700",
  },
};

const icons = {
  success: CheckCircle2,
  error: CircleAlert,
  info: Info,
};

export function Toaster() {
  const items = useToasts();
  if (!items.length) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-end gap-2.5 p-4 sm:inset-x-auto sm:right-4 sm:top-4 sm:max-w-[380px]"
      aria-live="polite"
      aria-relevant="additions"
    >
      {items.map((item) => {
        const Icon = icons[item.tone];
        const styles = toneStyles[item.tone];
        return (
          <div
            key={item.id}
            role={item.tone === "error" ? "alert" : "status"}
            className={cn(
              "toast-enter pointer-events-auto flex w-full gap-3 rounded-2xl border p-3.5 shadow-[0_18px_40px_-24px_rgba(15,44,68,0.55)]",
              styles.wrap,
            )}
          >
            <span className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl", styles.icon)}>
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-semibold text-navy">{item.title}</p>
              {item.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-mist hover:text-navy"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
