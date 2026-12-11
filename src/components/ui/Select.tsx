"use client";

import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

export type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: Array<string | SelectOption>;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  id?: string;
  name?: string;
  /** Compact trigger for tight layouts (tables). */
  size?: "md" | "sm";
};

function normalizeOptions(options: Array<string | SelectOption>): SelectOption[] {
  return options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );
}

export function Select({
  value,
  onChange,
  options,
  disabled = false,
  className,
  placeholder = "Select…",
  id,
  name,
  size = "md",
}: SelectProps) {
  const list = normalizeOptions(options);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const [mounted, setMounted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const reactId = useId();
  const listboxId = `${reactId}-listbox`;
  const triggerId = id ?? `${reactId}-trigger`;

  const selected = list.find((option) => option.value === value);
  const selectedIndex = list.findIndex((option) => option.value === value);

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const trigger = rootRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const menuMaxHeight = 240;
      const gap = 6;
      const spaceBelow = window.innerHeight - rect.bottom - gap;
      const spaceAbove = rect.top - gap;
      const openUpward = spaceBelow < Math.min(menuMaxHeight, list.length * 44) && spaceAbove > spaceBelow;

      setMenuStyle({
        position: "fixed",
        left: rect.left,
        width: Math.max(rect.width, 160),
        zIndex: 100,
        maxHeight: Math.min(menuMaxHeight, openUpward ? spaceAbove : spaceBelow),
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
  }, [open, list.length]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || listRef.current?.contains(target)) return;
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

  useEffect(() => {
    if (!open) return;
    const index = selectedIndex >= 0 ? selectedIndex : 0;
    setActiveIndex(index);
    queueMicrotask(() => {
      const item = listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);
      item?.scrollIntoView({ block: "nearest" });
    });
  }, [open, selectedIndex]);

  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  const moveActive = (delta: number) => {
    if (!list.length) return;
    setActiveIndex((current) => {
      const base = current < 0 ? (selectedIndex >= 0 ? selectedIndex : 0) : current;
      const next = (base + delta + list.length) % list.length;
      queueMicrotask(() => {
        const item = listRef.current?.querySelector<HTMLElement>(`[data-index="${next}"]`);
        item?.scrollIntoView({ block: "nearest" });
      });
      return next;
    });
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      moveActive(event.key === "ArrowDown" ? 1 : -1);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (activeIndex >= 0 && list[activeIndex]) {
        choose(list[activeIndex].value);
      }
      return;
    }

    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const listbox =
    open && mounted
      ? createPortal(
          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-labelledby={triggerId}
            tabIndex={-1}
            style={menuStyle}
            className="overflow-auto rounded-xl border border-line bg-white py-1 shadow-[0_16px_40px_-18px_rgba(18,52,86,0.55)]"
          >
            {list.map((option, index) => {
              const isSelected = option.value === value;
              const isActive = index === activeIndex;
              return (
                <li
                  key={option.value}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option.value)}
                  className={cn(
                    "cursor-pointer px-3.5 py-2.5 text-sm transition-colors",
                    isSelected
                      ? "bg-teal text-white"
                      : isActive
                        ? "bg-teal/10 text-navy"
                        : "bg-white text-ink",
                  )}
                >
                  {option.label}
                </li>
              );
            })}
          </ul>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <button
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          "flex w-full items-center justify-between gap-2 border border-line bg-white text-left text-sm text-ink outline-none transition",
          "hover:border-teal/60 focus:border-teal focus:ring-4 focus:ring-teal/15",
          "disabled:cursor-not-allowed disabled:opacity-55",
          size === "md" && "h-11 rounded-xl px-3.5",
          size === "sm" && "h-9 rounded-lg px-2.5",
          open && "border-teal ring-4 ring-teal/15",
        )}
      >
        <span className={cn("truncate", !selected && "text-slate-400")}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          className={cn(
            "shrink-0 text-slate-400 transition",
            size === "md" ? "h-4 w-4" : "h-3.5 w-3.5",
            open && "rotate-180 text-teal",
          )}
          aria-hidden
        />
      </button>
      {listbox}
    </div>
  );
}
