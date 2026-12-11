import { cn } from "@/lib/utils";

/** Cashmind brand mark — open C + rising cashflow/mind pulse */
export function LogoMark({
  className,
  title,
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <rect width="64" height="64" rx="16" fill="#0F2C44" />
      <path
        d="M48 19.2A18.2 18.2 0 1 0 48 45.8"
        stroke="#FFFFFF"
        strokeWidth="8.6"
        strokeLinecap="round"
      />
      <rect x="36.2" y="29.5" width="5.2" height="11.5" rx="2.6" fill="#FFFFFF" />
      <rect x="43.6" y="22.2" width="5.2" height="18.8" rx="2.6" fill="#8ECDD6" />
    </svg>
  );
}
