"use client";

/** Shared atmosphere — one depth field for copy + globe */
export function SplineHero() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="hero-atmosphere absolute inset-0" />
      <div className="hero-grid absolute inset-0" />
      <div className="parallax-glow absolute -left-16 top-20 h-72 w-72 rounded-full bg-teal/14 blur-[110px]" />
      <div className="absolute right-[4%] top-[14%] h-[40rem] w-[40rem] rounded-full bg-teal/16 blur-[150px]" />
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-void via-void/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-void via-void/65 to-transparent" />
    </div>
  );
}
