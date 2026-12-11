"use client";

import { useLenisScroll } from "@/components/landing/LenisProvider";
import { cn } from "@/lib/utils";

export function NavAnchor({
  href,
  children,
  className,
  onNavigate,
  "aria-label": ariaLabel,
}: {
  href: `#${string}`;
  children: React.ReactNode;
  className?: string;
  onNavigate?: () => void;
  "aria-label"?: string;
}) {
  const { scrollToSection } = useLenisScroll();

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={cn("cursor-pointer text-left", className)}
      onClick={() => {
        onNavigate?.();
        scrollToSection(href);
      }}
    >
      {children}
    </button>
  );
}
