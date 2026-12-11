"use client";

import { LenisProvider } from "@/components/landing/LenisProvider";

/** Lenis + GSAP ScrollTrigger bridge for the landing page */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return <LenisProvider>{children}</LenisProvider>;
}
