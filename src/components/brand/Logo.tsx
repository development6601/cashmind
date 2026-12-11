import Link from "next/link";
import { LogoMark } from "@/components/brand/LogoMark";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  href = "/",
  light = false,
  markOnly = false,
}: {
  className?: string;
  href?: string;
  light?: boolean;
  markOnly?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-w-0 items-center gap-2 font-display text-base font-bold tracking-tight sm:gap-2.5 sm:text-lg",
        light ? "text-white" : "text-navy",
        className,
      )}
      aria-label="Cashmind"
    >
      <LogoMark className="h-8 w-8 shrink-0 transition group-hover:scale-[1.03] sm:h-9 sm:w-9" />
      {markOnly ? null : (
        <span className="truncate">
          Cash<span className={light ? "text-teal-soft" : "text-teal"}>mind</span>
        </span>
      )}
    </Link>
  );
}
