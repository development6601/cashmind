"use client";

/**
 * Soft left-field atmosphere only — no hard lines cutting through the copy.
 * Depth comes from light, not decoration.
 */
export function HeroLeftAura() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[2] hidden overflow-hidden lg:block"
      aria-hidden
    >
      {/* Warm pool behind the headline — adds mass to the left band */}
      <div className="absolute left-[-5%] top-[22%] h-[62%] w-[48%] rounded-full bg-[radial-gradient(ellipse_at_40%_45%,rgba(46,139,154,0.2)_0%,rgba(18,52,86,0.28)_42%,transparent_72%)]" />

      {/* Secondary bloom near mid-gap so the void between copy and globe softens */}
      <div className="absolute left-[36%] top-[42%] h-64 w-64 -translate-y-1/2 rounded-full bg-teal/10 blur-[80px]" />

      {/* Sparse reflected motes — quiet, not a constellation map */}
      <div className="hero-float absolute left-[24%] top-[36%] h-1 w-1 rounded-full bg-teal-soft/70 shadow-[0_0_14px_rgba(126,200,211,0.65)]" />
      <div className="hero-float hero-float-delay absolute left-[31%] top-[54%] h-1.5 w-1.5 rounded-full bg-teal-soft/50 shadow-[0_0_12px_rgba(126,200,211,0.45)]" />
      <div className="hero-float absolute left-[42%] top-[44%] h-[3px] w-[3px] rounded-full bg-white/35" />
    </div>
  );
}
