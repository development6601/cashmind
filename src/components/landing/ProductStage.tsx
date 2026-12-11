"use client";

import { cn } from "@/lib/utils";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Image from "next/image";
import { useRef } from "react";

/**
 * Hero product visual — in-flow mock of the Cashmind workspace.
 * Lives in the hero grid so it never overlaps copy on tablet/mobile.
 */
export function ProductStage({ className }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce || !root.current) return;

      const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.4 });
      tl.fromTo(
        ".ps-bar",
        { scaleX: 0.15 },
        {
          scaleX: 1,
          duration: 1.1,
          stagger: 0.12,
          ease: "power2.out",
          transformOrigin: "left center",
        },
      )
        .fromTo(
          ".ps-pulse",
          { opacity: 0, y: 10, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "power3.out" },
          "-=0.35",
        )
        .to(".ps-pulse", { opacity: 0, y: -8, duration: 0.45, delay: 1.8, ease: "power1.in" })
        .to(".ps-bar", { scaleX: 0.35, duration: 0.6, stagger: 0.06, ease: "power1.inOut" }, "-=0.2");

      gsap.to(".ps-ticker", {
        xPercent: -40,
        duration: 18,
        ease: "none",
        repeat: -1,
      });

      gsap.to(".ps-ring", {
        strokeDashoffset: 40,
        duration: 2.8,
        ease: "power1.inOut",
        yoyo: true,
        repeat: -1,
      });

      gsap.fromTo(
        ".ps-float",
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, stagger: 0.15, ease: "power3.out", delay: 0.35 },
      );

      gsap.to(".ps-float-a", {
        y: -8,
        duration: 3.2,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      });
      gsap.to(".ps-float-b", {
        y: 10,
        duration: 3.8,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        delay: 0.4,
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={cn("relative w-full min-w-0", className)} aria-hidden>
      {/* Compact preview — phones, tablets, and mid desktops (< xl) */}
      <div className="relative xl:hidden">
        <div className="overflow-hidden rounded-[20px] border border-white/15 bg-white shadow-[0_28px_70px_-30px_rgba(0,0,0,0.65)] sm:rounded-[24px]">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="ml-2 text-[10px] font-semibold tracking-wide text-slate-400 sm:text-[11px]">
              Workspace · Collections
            </span>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal">Today</p>
                <p className="mt-1 truncate font-display text-lg font-bold tracking-tight text-navy sm:text-xl">
                  Cash & collections
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[10px] text-slate-400">Cash</p>
                <p className="font-display text-base font-bold tabular-nums text-navy sm:text-lg">₹48.2L</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: "In", value: "₹12.4L" },
                { label: "Out", value: "₹7.1L" },
                { label: "AR", value: "₹9.8L" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-mist/70 px-2 py-2.5 sm:px-3 sm:py-3">
                  <p className="text-[9px] uppercase tracking-wide text-slate-400 sm:text-[10px]">{item.label}</p>
                  <p className="mt-1 font-display text-sm font-bold tabular-nums text-navy sm:text-base">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2">
              {[70, 48, 82].map((width, index) => (
                <div key={index} className="h-2 overflow-hidden rounded-full bg-mist">
                  <div
                    className="ps-bar h-full origin-left rounded-full bg-gradient-to-r from-teal to-teal-deep"
                    style={{ width: `${width}%`, transform: "scaleX(0.2)" }}
                  />
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-line bg-gradient-to-r from-navy to-navy-soft px-3.5 py-3 text-white">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-teal-soft">Health</p>
                <p className="mt-0.5 text-xs text-white/65">Stable runway</p>
              </div>
              <p className="font-display text-2xl font-bold">86</p>
            </div>
          </div>
        </div>

        <div className="ps-pulse absolute -bottom-3 right-3 max-w-[170px] rounded-2xl border border-emerald-200/80 bg-white px-3 py-2.5 shadow-[0_14px_32px_-14px_rgba(0,0,0,0.45)] sm:right-5 sm:max-w-[190px]">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-emerald-700">Payment received</p>
          <p className="mt-0.5 text-xs font-semibold text-navy sm:text-sm">INV-1048 · ₹1,85,000</p>
        </div>
      </div>

      {/* Full desktop stage — xl+ only (avoids overlap at ~1024–1280) */}
      <div className="relative hidden xl:block">
        <div className="ps-float relative">
          <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-white shadow-[0_40px_100px_-36px_rgba(0,0,0,0.65)]">
            <div className="flex h-12 items-center gap-2 border-b border-line px-5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-3 text-[11px] font-semibold tracking-wide text-slate-400">
                Workspace · Collections
              </span>
            </div>

            <div className="grid min-h-[520px] grid-cols-[148px_1fr] 2xl:min-h-[580px] 2xl:grid-cols-[168px_1fr]">
              <aside className="border-r border-line bg-gradient-to-b from-navy to-navy-soft p-4 text-white">
                <p className="font-display text-sm font-bold">
                  Cash<span className="text-teal-soft">mind</span>
                </p>
                <div className="mt-6 space-y-1.5 text-[11px] font-medium text-white/55">
                  {["Dashboard", "Cash flow", "Invoices", "Collections", "Copilot"].map((item, index) => (
                    <div
                      key={item}
                      className={cn("rounded-lg px-2.5 py-2", index === 3 ? "bg-white/12 text-white" : "")}
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </aside>

              <div className="relative overflow-hidden p-5">
                <div className="flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal">Today</p>
                    <p className="mt-1 font-display text-2xl font-bold tracking-tight text-navy">
                      Cash & collections
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[11px] text-slate-400">Available cash</p>
                    <p className="font-display text-xl font-bold tabular-nums text-navy">₹48.2L</p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  {[
                    { label: "In", value: "₹12.4L", tone: "text-teal" },
                    { label: "Out", value: "₹7.1L", tone: "text-navy" },
                    { label: "AR open", value: "₹9.8L", tone: "text-navy" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-line bg-mist/70 px-3 py-3">
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">{item.label}</p>
                      <p className={cn("mt-1 font-display text-lg font-bold tabular-nums", item.tone)}>
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-[1.1fr_0.9fr] gap-4">
                  <div className="rounded-2xl border border-line bg-white p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-navy">In vs out · 11 months</p>
                      <p className="text-[10px] text-slate-400">Live</p>
                    </div>
                    <div className="space-y-2.5">
                      {[72, 54, 81, 46, 63, 38].map((width, index) => (
                        <div key={index} className="space-y-1">
                          <div className="h-2 overflow-hidden rounded-full bg-mist">
                            <div
                              className="ps-bar h-full origin-left rounded-full bg-gradient-to-r from-teal to-teal-deep"
                              style={{ width: `${width}%`, transform: "scaleX(0.2)" }}
                            />
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-mist">
                            <div
                              className="ps-bar h-full origin-left rounded-full bg-navy/55"
                              style={{ width: `${Math.max(28, 100 - width)}%`, transform: "scaleX(0.2)" }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="relative rounded-2xl border border-line bg-gradient-to-br from-navy to-navy-soft p-4 text-white">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-teal-soft">Health</p>
                    <div className="mt-3 flex items-center gap-3">
                      <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
                        <circle cx="36" cy="36" r="28" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="7" />
                        <circle
                          className="ps-ring"
                          cx="36"
                          cy="36"
                          r="28"
                          fill="none"
                          stroke="var(--teal-soft)"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray="176"
                          strokeDashoffset="48"
                        />
                      </svg>
                      <div>
                        <p className="font-display text-3xl font-bold">86</p>
                        <p className="text-xs text-white/60">Stable</p>
                      </div>
                    </div>
                    <p className="mt-4 text-xs leading-relaxed text-white/65">
                      Overdue AR is down. Runway holds above six months.
                    </p>
                  </div>
                </div>

                <div className="mt-4 overflow-hidden rounded-xl border border-line bg-mist/60">
                  <div className="ps-ticker flex w-max gap-8 whitespace-nowrap px-4 py-2.5 text-[11px] font-medium text-slate-500">
                    {[
                      "INV-1048 · Paid · HDFC UPI",
                      "INV-1051 · Reminder sent",
                      "INV-1042 · Partial · Card",
                      "Harbor Labs · ₹2.4L collected",
                      "Nova Commerce · link opened",
                      "Webhook · payment.succeeded",
                      "INV-1048 · Paid · HDFC UPI",
                      "INV-1051 · Reminder sent",
                      "INV-1042 · Partial · Card",
                    ].map((item, index) => (
                      <span key={`${item}-${index}`} className="inline-flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-teal" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="ps-float ps-float-a absolute right-[4%] top-[10%] max-w-[180px] rounded-2xl border border-white/15 bg-[#0f2c44]/92 px-4 py-3 text-white shadow-[0_20px_50px_-24px_rgba(0,0,0,0.7)] backdrop-blur-md">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-soft">Collected</p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums">₹15,450</p>
            <p className="mt-0.5 text-[11px] text-white/55">UPI · today</p>
          </div>

          <div className="ps-float ps-float-b absolute -right-2 bottom-[14%] max-w-[200px] rounded-2xl border border-teal/30 bg-teal px-4 py-3.5 text-white shadow-[0_20px_50px_-20px_rgba(31,138,150,0.8)]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75">Monthly balance</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">₹24.5L</p>
            <div className="mt-2 flex h-8 items-end gap-1">
              {[40, 55, 48, 70, 62, 85, 78].map((h, i) => (
                <span key={i} className="flex-1 rounded-sm bg-white/35" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>

          <div className="ps-pulse absolute bottom-8 left-[18%] max-w-[200px] rounded-2xl border border-emerald-200/80 bg-white px-3.5 py-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)]">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Payment received</p>
            <p className="mt-1 text-sm font-semibold text-navy">INV-1048 · ₹1,85,000</p>
            <p className="mt-0.5 text-[11px] text-slate-500">UPI · just now</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Full-bleed atmosphere behind the hero grid — never competes with copy. */
export function HeroAtmosphere() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <Image
        src="/images/landing/hero-atmosphere.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[70%_center] opacity-35"
      />
      <div className="absolute inset-0 bg-[#071820]/82" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 85% 40%, rgba(31,138,150,0.22), transparent 55%), linear-gradient(180deg, rgba(7,24,32,0.55) 0%, rgba(7,24,32,0.35) 40%, #071820 100%)",
        }}
      />
    </div>
  );
}
