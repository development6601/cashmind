"use client";

import { cn } from "@/lib/utils";
import { getDemoToday } from "@/lib/demo-calendar";
import { formatDate } from "@/lib/format";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toKey(year: number, monthIndex: number, day: number) {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function parseKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return { year, month, day };
}

export function DatePicker({
  value,
  onChange,
  className,
  id,
  name,
  required,
  disabled,
  minDate,
  maxDate,
  allowFuture = false,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  minDate?: string;
  maxDate?: string;
  /** When true, dates after demo today are allowed unless maxDate is set. */
  allowFuture?: boolean;
}) {
  const today = getDemoToday();
  const effectiveMax = maxDate ?? (allowFuture ? undefined : today);
  const effectiveMin = minDate;

  const selected = parseKey(value) ?? parseKey(today)!;
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [viewYear, setViewYear] = useState(selected.year);
  const [viewMonth, setViewMonth] = useState(selected.month);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reactId = useId();
  const triggerId = id ?? `${reactId}-trigger`;
  const panelId = `${reactId}-panel`;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const next = parseKey(value) ?? parseKey(today)!;
    setViewYear(next.year);
    setViewMonth(next.month);
  }, [open, value, today]);

  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const trigger = rootRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const panelWidth = Math.max(rect.width, 288);
      const panelHeight = 340;
      const gap = 6;
      const spaceBelow = window.innerHeight - rect.bottom - gap;
      const spaceAbove = rect.top - gap;
      const openUpward = spaceBelow < panelHeight && spaceAbove > spaceBelow;
      const left = Math.min(rect.left, window.innerWidth - panelWidth - 12);

      setMenuStyle({
        position: "fixed",
        left: Math.max(12, left),
        width: panelWidth,
        zIndex: 110,
        ...(openUpward
          ? { bottom: window.innerHeight - rect.top + gap }
          : { top: rect.bottom + gap }),
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const days = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ key: string; day: number; inMonth: boolean; disabled: boolean } | null> = [];

    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = toKey(viewYear, viewMonth, day);
      const disabled =
        (effectiveMin != null && key < effectiveMin) || (effectiveMax != null && key > effectiveMax);
      cells.push({ key, day, inMonth: true, disabled });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth, effectiveMin, effectiveMax]);

  const clampValue = (next: string) => {
    let result = next;
    if (effectiveMin && result < effectiveMin) result = effectiveMin;
    if (effectiveMax && result > effectiveMax) result = effectiveMax;
    return result;
  };

  const choose = (next: string) => {
    onChange(clampValue(next));
    setOpen(false);
  };

  const shiftMonth = (delta: number) => {
    const date = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
    }
  };

  const label = value ? formatDate(value) : "Select date";

  const panel =
    open && mounted
      ? createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-modal="false"
            aria-label="Choose date"
            style={menuStyle}
            className="overflow-hidden rounded-2xl border border-line bg-white p-3 shadow-[0_20px_50px_-20px_rgba(18,52,86,0.55)]"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-navy transition hover:bg-mist"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <p className="font-display text-sm font-bold text-navy">
                {MONTHS[viewMonth]} {viewYear}
              </p>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-navy transition hover:bg-mist"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1 text-center text-[10px] font-semibold uppercase tracking-wide text-muted">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {days.map((cell, index) => {
                if (!cell) {
                  return <div key={`empty-${index}`} className="h-9" />;
                }
                const isSelected = cell.key === value;
                const isToday = cell.key === today;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={cell.disabled}
                    onClick={() => choose(cell.key)}
                    className={cn(
                      "h-9 rounded-xl text-sm font-semibold transition",
                      cell.disabled && "cursor-not-allowed text-slate-300",
                      !cell.disabled && !isSelected && "text-navy hover:bg-mist",
                      isToday && !isSelected && "ring-1 ring-teal/35",
                      isSelected && "bg-teal text-white shadow-sm hover:bg-teal-deep",
                    )}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
              <button
                type="button"
                className="text-sm font-semibold text-slate-500 transition hover:text-navy"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                Clear
              </button>
              <button
                type="button"
                className="text-sm font-semibold text-teal transition hover:text-teal-deep"
                disabled={
                  (effectiveMin != null && today < effectiveMin) ||
                  (effectiveMax != null && today > effectiveMax)
                }
                onClick={() => choose(today)}
              >
                Today
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className="relative">
      {name ? <input type="hidden" name={name} value={value} required={required} /> : null}
      <button
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => !disabled && setOpen((current) => !current)}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          className,
          "inline-flex items-center justify-between gap-2 text-left",
          !className &&
            "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none transition focus:border-teal focus:ring-4 focus:ring-teal/15",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <span className={cn("truncate", !value && "text-slate-400")}>{label}</span>
        <Calendar className="h-4 w-4 shrink-0 text-muted" aria-hidden />
      </button>
      {panel}
    </div>
  );
}
