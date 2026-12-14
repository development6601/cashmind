"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SiteNav } from "@/components/landing/SiteNav";
import { HeroAtmosphere, ProductStage } from "@/components/landing/ProductStage";
import { SmoothScroll } from "@/components/landing/SmoothScroll";
import { NavAnchor } from "@/components/landing/NavAnchor";
import { toast, toastError } from "@/lib/toast-store";
import { validateEmail } from "@/lib/validation";
import type { LandingFeature, LandingWorkflowStep } from "@/types";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Link2,
  Mail,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";

const FLOW_IMAGES = [
  "/images/landing/flow-01.jpg",
  "/images/landing/flow-02.jpg",
  "/images/landing/flow-03.jpg",
  "/images/landing/flow-04.jpg",
  "/images/landing/flow-05.jpg",
] as const;

const WORKSPACE_TILES = [
  {
    title: "Management",
    blurb: "Track invoice states, owners, and next actions in one queue.",
    image: "/images/landing/workspace-team.jpg",
    alt: "Finance team collaborating around laptops in a bright office",
  },
  {
    title: "Contactless pay",
    blurb: "Share a link or QR — clients pay with UPI, card, or netbanking.",
    image: "/images/landing/contactless.jpg",
    alt: "Customer completing a contactless payment on a phone",
  },
  {
    title: "Reminders",
    blurb: "Pre-due nudges and overdue escalations that actually convert.",
    image: "/images/landing/reminders.jpg",
    alt: "Email and messaging notifications on a laptop desk",
  },
  {
    title: "Analytics",
    blurb: "Cash in, cash out, and collection velocity — board-ready at a glance.",
    image: "/images/landing/analytics.jpg",
    alt: "Analytics charts and dashboards on a laptop screen",
  },
] as const;

const TESTIMONIAL_AVATARS: Record<string, string> = {
  "Neha Kapoor": "/images/landing/avatar-neha.jpg",
  "Vikram Desai": "/images/landing/avatar-vikram.jpg",
};

gsap.registerPlugin(ScrollTrigger, useGSAP);

const featureIcons: Record<string, typeof Link2> = {
  collections: Link2,
  cashflow: TrendingUp,
  copilot: Sparkles,
  rbac: Shield,
  reminders: Mail,
  reports: FileText,
};

export function LandingExperience({
  description,
  features,
  workflow,
  stats,
  testimonials = [],
  trust = [],
}: {
  description: string;
  features: LandingFeature[];
  workflow: LandingWorkflowStep[];
  stats: { label: string; value: string }[];
  testimonials?: { quote: string; name: string; role: string }[];
  trust?: string[];
}) {
  const root = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const workspaceTrackRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  function scrollSnapTrack(
    track: HTMLDivElement | null,
    direction: -1 | 1,
    cardSelector: string,
  ) {
    if (!track) return;
    const card = track.querySelector<HTMLElement>(cardSelector);
    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "16") || 16;
    const step = (card?.offsetWidth ?? Math.round(track.clientWidth * 0.85)) + gap;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  function scrollFlowCards(direction: -1 | 1) {
    scrollSnapTrack(trackRef.current, direction, "article.flow-card");
  }

  function scrollWorkspaceCards(direction: -1 | 1) {
    scrollSnapTrack(workspaceTrackRef.current, direction, "article.workspace-card");
  }

  const onHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;

    const value = email.trim();
    const error = validateEmail(value);
    if (error) {
      toastError("Check your email", error);
      return;
    }

    setSending(true);
    // Demo frontend: simulate a short send, then confirm like a live invite flow.
    window.setTimeout(() => {
      toast({
        tone: "success",
        durationMs: 5600,
        title: "Email sent",
        description: `We've sent a confirmation link to ${value}. Open it to continue with Cashmind.`,
      });
      setEmail("");
      setSending(false);
    }, 450);
  };

  useGSAP(
    () => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const toggleIn = "play none none reverse" as const;
      const dur = reduceMotion ? 0.01 : 0.85;
      const ease = "power3.out";

      const reveal = (
        targets: gsap.TweenTarget,
        from: gsap.TweenVars,
        to: gsap.TweenVars,
        trigger: Element | string | null | undefined,
        extras: ScrollTrigger.Vars = {},
      ) => {
        if (!trigger) return;
        gsap.set(targets, from);
        gsap.to(targets, {
          ...to,
          duration: to.duration ?? dur,
          ease: to.ease ?? ease,
          overwrite: "auto",
          scrollTrigger: {
            trigger,
            start: "top 85%",
            toggleActions: toggleIn,
            ...extras,
          },
        });
      };

      gsap.fromTo(
        ".hero-reveal",
        { y: reduceMotion ? 0 : 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: reduceMotion ? 0.01 : 0.9,
          stagger: reduceMotion ? 0 : 0.08,
          ease: "power3.out",
          delay: reduceMotion ? 0 : 0.05,
        },
      );

      gsap.to(".hero-copy", {
        opacity: 0.25,
        y: reduceMotion ? 0 : -16,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero-shell",
          start: "65% top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Pin collections BEFORE measuring reveal sections below it. Otherwise those
      // triggers fire during the pin scroll (off-screen) and finish before the user sees them.
      const pin = pinRef.current;
      const track = trackRef.current;
      const canPin = window.matchMedia("(min-width: 900px)").matches;
      if (pin && track && !reduceMotion && canPin) {
        const getScroll = () => Math.max(0, track.scrollWidth - window.innerWidth);
        gsap.to(track, {
          x: () => -getScroll(),
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: () => `+=${getScroll()}`,
            scrub: 1,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
      } else if (track) {
        gsap.set(track, { clearProps: "transform" });
      }

      gsap.utils.toArray<HTMLElement>(".flow-card").forEach((card) => {
        reveal(card, { y: 30, opacity: 0 }, { y: 0, opacity: 1 }, card, { start: "top 90%" });
      });

      // Per-item triggers (not section-level): pinned Collections above can make a
      // section trigger fire while cards are still off-screen. Each item animates
      // when it actually enters the viewport.
      gsap.utils.toArray<HTMLElement>(".reveal-item").forEach((item) => {
        gsap.fromTo(
          item,
          { y: reduceMotion ? 0 : 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: dur,
            ease,
            immediateRender: false,
            overwrite: "auto",
            scrollTrigger: {
              trigger: item,
              start: "top 88%",
              toggleActions: toggleIn,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>(".stat-item").forEach((item) => {
        const valueEl = item.querySelector<HTMLElement>(".stat-value");
        const raw = valueEl?.dataset.value ?? "";
        const numeric = Number(String(raw).replace(/[^\d.]/g, ""));
        const suffix = String(raw).replace(/[\d.]/g, "");
        if (!valueEl || Number.isNaN(numeric)) {
          reveal(item, { y: 24, opacity: 0 }, { y: 0, opacity: 1 }, item.closest("section"));
          return;
        }
        const obj = { val: 0 };
        gsap.set(item, { opacity: 0, y: reduceMotion ? 0 : 20 });
        ScrollTrigger.create({
          trigger: item,
          start: "top 88%",
          invalidateOnRefresh: true,
          onEnter: () => {
            gsap.to(item, { opacity: 1, y: 0, duration: 0.5, ease });
            gsap.to(obj, {
              val: numeric,
              duration: reduceMotion ? 0.01 : 1.2,
              ease: "power2.out",
              onUpdate: () => {
                valueEl.textContent = `${Math.round(obj.val)}${suffix}`;
              },
            });
          },
        });
      });

      const footerMark = document.querySelector(".footer-wordmark");
      if (footerMark) {
        reveal(
          footerMark,
          { opacity: 0, y: reduceMotion ? 0 : 24 },
          { opacity: 1, y: 0, duration: reduceMotion ? 0.01 : 1 },
          footerMark.closest("footer") ?? footerMark,
          { start: "top 92%" },
        );
      }

      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    },
    { scope: root },
  );

  useLayoutEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    refresh();
    window.addEventListener("resize", refresh);
    // Remeasure after images/layout settle so pin distance includes all 5 cards.
    const t1 = window.setTimeout(refresh, 120);
    const t2 = window.setTimeout(refresh, 600);
    const imgs = Array.from(
      document.querySelectorAll<HTMLImageElement>("#collections img, .workspace-card img"),
    );
    imgs.forEach((img) => {
      if (!img.complete) img.addEventListener("load", refresh, { once: true });
    });
    return () => {
      window.removeEventListener("resize", refresh);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const primaryFeatures = features.slice(0, 4);
  const spotlightChecks = [
    "Payment links that mark paid only after verified gateway events",
    "Timed reminders that shrink days sales outstanding",
    "Cash, runway, and health updated from booked activity",
    "Role-aware copilots that never overshare across tenants",
  ];

  return (
    <SmoothScroll>
      <div ref={root} className="landing-root overflow-x-clip bg-canvas text-ink">
        <SiteNav />

        {/* HERO — stacked on mobile/tablet, split grid on desktop (no absolute overlap) */}
        <section className="hero-shell relative overflow-hidden bg-[#071820]">
          <HeroAtmosphere />

          <div className="relative z-10 mx-auto grid min-h-[100svh] w-full max-w-[92rem] grid-cols-1 items-start gap-8 px-5 pb-14 pt-[5.5rem] sm:gap-10 sm:px-8 sm:pb-16 sm:pt-24 lg:px-10 lg:pb-16 lg:pt-24 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)] xl:items-center xl:gap-12 xl:px-12 xl:pb-20 2xl:gap-14 2xl:px-14">
            <div className="hero-copy relative z-20 w-full max-w-2xl xl:max-w-none">
              <h1 className="hero-reveal font-display text-[clamp(2.6rem,7.2vw,5.4rem)] font-bold leading-[0.92] tracking-[-0.045em] text-white">
                Cash<span className="text-teal-soft">mind</span>
              </h1>
              <p className="hero-reveal mt-4 max-w-[34rem] font-display text-[clamp(1.2rem,2.8vw,1.95rem)] font-semibold leading-snug tracking-[-0.02em] text-white/90 sm:mt-5">
                Financial operations{" "}
                <span className="text-teal-soft">built to grow your cash.</span>
              </p>
              <p className="hero-reveal mt-4 max-w-[32rem] text-[1.02rem] leading-relaxed text-white/55 sm:mt-5 sm:text-[1.12rem]">
                Collect faster. See every number clearly. Ask your books with role-aware AI —
                one workspace for modern finance teams.
              </p>

              <form
                onSubmit={onHeroSubmit}
                className="hero-reveal mt-8 flex w-full max-w-xl flex-col gap-3 sm:mt-10 sm:flex-row sm:items-stretch"
              >
                <label className="sr-only" htmlFor="hero-email">
                  Work email
                </label>
                <input
                  id="hero-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="Enter your work email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="box-border h-12 w-full min-w-0 rounded-2xl border border-white/15 bg-white px-4 text-[15px] leading-normal text-navy placeholder:text-slate-400 outline-none ring-teal/30 transition focus:ring-4 sm:h-14 sm:min-w-0 sm:flex-1 sm:px-5"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="box-border inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-teal px-6 text-[15px] font-semibold leading-normal text-white transition hover:bg-teal-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal/35 disabled:cursor-not-allowed disabled:opacity-70 sm:h-14 sm:w-auto"
                >
                  {sending ? "Sending…" : "Get started"}
                  {!sending ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
                </button>
              </form>

              <p className="hero-reveal mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/45 sm:mt-6">
                <span>14-day free trial</span>
                <span className="h-1 w-1 rounded-full bg-white/30" aria-hidden />
                <span>No credit card required</span>
                <span className="h-1 w-1 rounded-full bg-white/30" aria-hidden />
                <span>Live demo workspace</span>
              </p>
              <span className="sr-only">{description}</span>
            </div>

            <div className="hero-reveal relative z-10 w-full min-w-0 overflow-visible pb-2 xl:pb-4">
              <ProductStage />
            </div>
          </div>
        </section>

        {/* TRUST + STATS */}
        <section className="reveal-section border-b border-line bg-white px-5 sm:px-8" aria-label="Proof">
          <div className="mx-auto max-w-7xl py-12 sm:py-16">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
              <div className="max-w-md">
                <p className="reveal-item text-[11px] font-semibold uppercase tracking-[0.26em] text-teal">
                  Why teams switch
                </p>
                <h2 className="reveal-item mt-3 font-display text-[clamp(1.5rem,3.5vw,2.2rem)] font-bold leading-tight tracking-[-0.02em] text-navy">
                  Linking cash, collections, and decisions in one system.
                </h2>
              </div>
              {trust.length ? (
                <div className="reveal-item flex flex-wrap gap-x-5 gap-y-3">
                  {trust.map((item) => (
                    <p
                      key={item}
                      className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 sm:text-[13px]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden />
                      {item}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 border-t border-line pt-10 sm:gap-x-6 sm:gap-y-10 sm:pt-12 lg:grid-cols-4 lg:gap-8">
              {stats.map((stat) => (
                <div key={stat.label} className="stat-item min-w-0">
                  <p
                    className="stat-value font-display text-3xl font-bold tracking-tight text-navy tabular-nums sm:text-4xl lg:text-5xl"
                    data-value={stat.value}
                  >
                    {stat.value}
                  </p>
                  <p className="mt-2 max-w-[13rem] text-xs leading-snug text-slate-500 sm:text-sm">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES — Finora-style icon grid */}
        <section id="product" className="reveal-section scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24 lg:py-28">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="reveal-item text-[11px] font-semibold uppercase tracking-[0.26em] text-teal">
                Product
              </p>
              <h2 className="reveal-item mt-3 font-display text-[clamp(1.7rem,4.2vw,3.1rem)] font-bold leading-[1.08] tracking-[-0.03em] text-navy">
                A technology-driven future for finance operations.
              </h2>
              <p className="reveal-item mt-4 text-[0.98rem] leading-relaxed text-slate-600 sm:text-base">
                Everything finance opens every morning — collections, cash, permissions, and AI —
                without spreadsheet guesswork.
              </p>
            </div>

            <div className="mt-10 grid gap-x-8 gap-y-10 sm:mt-14 sm:grid-cols-2 sm:gap-y-12 lg:grid-cols-4">
              {primaryFeatures.map((feature) => {
                const Icon = featureIcons[feature.id] ?? Sparkles;
                return (
                  <article key={feature.id} className="reveal-item group">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-teal/10 text-teal transition group-hover:bg-teal group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold tracking-tight text-navy">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">{feature.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SPLIT — Finora secondary hero energy */}
        <section className="reveal-section border-y border-line bg-white px-5 py-16 sm:px-8 sm:py-24 lg:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="min-w-0">
              <p className="reveal-item text-[11px] font-semibold uppercase tracking-[0.26em] text-teal">
                Collections
              </p>
              <h2 className="reveal-item mt-3 font-display text-[clamp(1.7rem,4.2vw,2.9rem)] font-bold leading-[1.08] tracking-[-0.03em] text-navy">
                Accept payments effortlessly — without the inbox chase.
              </h2>
              <p className="reveal-item mt-4 text-[0.98rem] leading-relaxed text-slate-600 sm:text-base">
                Issue invoices, share pay links, nudge on schedule, and confirm paid only when the
                gateway says so. Cash and AR stay in sync.
              </p>
              <ul className="mt-7 space-y-3.5 sm:mt-8">
                {spotlightChecks.map((item) => (
                  <li key={item} className="reveal-item flex gap-3 text-sm leading-snug text-slate-700">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-teal/12 text-teal">
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <div className="reveal-item mt-8 sm:mt-9">
                <NavAnchor
                  href="#collections"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal px-5 text-sm font-semibold text-white transition hover:bg-teal-deep"
                >
                  See the flow
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </NavAnchor>
              </div>
            </div>

            <div className="reveal-item relative mx-auto w-full max-w-lg lg:mx-0 lg:max-w-none">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] sm:aspect-[5/4] sm:rounded-[28px] lg:aspect-[4/5]">
                <Image
                  src="/images/landing/collections-online.jpg"
                  alt="Client paying an invoice online with a card on a laptop"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071820]/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto">
                  <div className="max-w-[220px] rounded-2xl border border-white/20 bg-white/95 px-3.5 py-3 shadow-[0_18px_40px_-18px_rgba(15,44,68,0.55)] backdrop-blur-sm sm:px-4 sm:py-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal">
                      Live checkout
                    </p>
                    <p className="mt-1 font-display text-base font-bold text-navy sm:text-lg">INV-1048</p>
                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Harbor Labs · paid via UPI</p>
                    <p className="mt-2 font-display text-xl font-bold tabular-nums text-navy sm:text-2xl">
                      ₹1,85,000
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WORKFLOW — native swipe on mobile/tablet, pinned scrub on desktop */}
        <section id="collections" className="scroll-mt-24">
          <div ref={pinRef} className="relative overflow-hidden bg-[#071820]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(31,138,150,0.28),transparent_50%)]" />

            <div className="relative px-5 pb-2 pt-16 sm:px-8 sm:pt-20 min-[900px]:hidden">
              <div className="mx-auto max-w-7xl text-white">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-teal-soft">
                  Smart collection
                </p>
                <h2 className="mt-3 max-w-lg font-display text-[clamp(1.75rem,7vw,2.6rem)] font-bold leading-[1.05] tracking-[-0.03em]">
                  Invoice to paid — without the chase.
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/60">
                  Swipe or use the arrows: issue, pay link, remind, confirm, sync.
                </p>
              </div>
            </div>

            <div
              ref={trackRef}
              className="relative flex w-max items-stretch gap-4 px-5 pb-6 pt-6 sm:gap-6 sm:px-8 sm:pb-8 max-[899px]:w-full max-[899px]:snap-x max-[899px]:snap-mandatory max-[899px]:overflow-x-auto max-[899px]:scroll-px-5 max-[899px]:[-ms-overflow-style:none] max-[899px]:[scrollbar-width:none] max-[899px]:[&::-webkit-scrollbar]:hidden min-[900px]:h-[100svh] min-[900px]:items-center min-[900px]:gap-8 min-[900px]:overflow-visible min-[900px]:px-0 min-[900px]:pb-0 min-[900px]:pt-0 min-[900px]:pl-[max(4rem,calc((100vw-80rem)/2))] min-[900px]:pr-[5%] xl:gap-10 xl:pl-[max(5rem,calc((100vw-80rem)/2))]"
            >
              <div className="flow-card hidden w-[min(28vw,340px)] shrink-0 text-white min-[900px]:block xl:w-[min(30vw,380px)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-teal-soft">
                  Smart collection
                </p>
                <h2 className="mt-4 font-display text-[clamp(1.9rem,3.4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.03em]">
                  Invoice to paid — without the chase.
                </h2>
                <p className="mt-5 text-sm leading-relaxed text-white/60 sm:text-base">
                  Scroll through the path finance actually runs: issue, pay link, remind, confirm,
                  sync.
                </p>
              </div>

              {workflow.map((step, index) => (
                <article
                  key={step.step}
                  className="flow-card relative h-[360px] w-[min(82vw,320px)] shrink-0 snap-center overflow-hidden rounded-[24px] border border-white/10 text-white sm:h-[400px] sm:w-[340px] sm:rounded-[28px] min-[900px]:h-[min(78vh,620px)] min-[900px]:w-[min(38vw,420px)] xl:w-[min(36vw,460px)]"
                >
                  <Image
                    src={FLOW_IMAGES[index % FLOW_IMAGES.length]}
                    alt=""
                    fill
                    sizes="(min-width: 900px) 420px, 340px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041018] via-[#071820]/80 to-[#071820]/35" />
                  <div className="relative flex h-full flex-col p-5 sm:p-7 min-[900px]:p-8 xl:p-9">
                    <span className="font-display text-5xl font-bold text-teal-soft/70 sm:text-6xl min-[900px]:text-7xl">
                      {step.step}
                    </span>
                    <h3 className="mt-auto font-display text-2xl font-semibold tracking-tight sm:text-3xl min-[900px]:text-[2rem] xl:text-[2.15rem]">
                      {step.title}
                    </h3>
                    <p className="mt-3 max-w-[22rem] text-sm leading-relaxed text-white/75 min-[900px]:mt-4 min-[900px]:text-[15px]">
                      {step.description}
                    </p>
                  </div>
                </article>
              ))}

            </div>

            <div className="relative flex items-center justify-center gap-3 px-5 pb-14 min-[900px]:hidden sm:px-8 sm:pb-16">
              <button
                type="button"
                onClick={() => scrollFlowCards(-1)}
                aria-label="Previous collection step"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-teal-soft/50 hover:bg-white/10 active:scale-95"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => scrollFlowCards(1)}
                aria-label="Next collection step"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-teal-soft/50 hover:bg-white/10 active:scale-95"
              >
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </div>
        </section>

        {/* CAPABILITY SHOWCASE — snap carousel on phone, grid from md up */}
        <section className="reveal-section overflow-x-clip bg-mist/60 py-14 sm:py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="reveal-item text-[11px] font-semibold uppercase tracking-[0.26em] text-teal">
                Workspace
              </p>
              <h2 className="reveal-item mt-3 font-display text-[clamp(1.55rem,6vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-navy">
                Boost your finance stack with tools that stay in sync.
              </h2>
            </div>
          </div>

          <div
            ref={workspaceTrackRef}
            className="mt-8 flex gap-4 overflow-x-auto px-5 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] snap-x snap-mandatory scroll-px-5 sm:mt-10 sm:gap-5 sm:px-8 sm:scroll-px-8 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-8 md:pb-0 lg:mx-auto lg:max-w-7xl lg:px-8 [&::-webkit-scrollbar]:hidden"
          >
            {WORKSPACE_TILES.map((tile) => (
              <article
                key={tile.title}
                className="workspace-card reveal-item group w-[min(86vw,340px)] shrink-0 snap-center overflow-hidden rounded-[22px] border border-line bg-white sm:w-[min(70vw,380px)] sm:rounded-[24px] md:w-auto"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={tile.image}
                    alt={tile.alt}
                    fill
                    sizes="(max-width: 767px) 86vw, 50vw"
                    className="object-cover transition duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 sm:p-6 md:p-7">
                  <h3 className="font-display text-lg font-semibold tracking-tight text-navy sm:text-xl">
                    {tile.title}
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                    {tile.blurb}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-center gap-3 px-5 md:hidden sm:px-8">
            <button
              type="button"
              onClick={() => scrollWorkspaceCards(-1)}
              aria-label="Previous workspace card"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-navy shadow-sm transition hover:border-teal/40 hover:text-teal active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => scrollWorkspaceCards(1)}
              aria-label="Next workspace card"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-navy shadow-sm transition hover:border-teal/40 hover:text-teal active:scale-95"
            >
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </section>

        {/* INTELLIGENCE — Tranza security split */}
        <section id="intelligence" className="reveal-section scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24 lg:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="reveal-item order-2 lg:order-1">
              <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-[22px] border border-line shadow-[0_30px_70px_-40px_rgba(15,44,68,0.55)] sm:rounded-[28px]">
                <div className="relative aspect-[4/3] sm:aspect-[4/5]">
                  <Image
                    src="/images/landing/intelligence.jpg"
                    alt="Finance leads reviewing cash insights together in a modern office"
                    fill
                    sizes="(max-width: 1024px) 100vw, 28rem"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071820]/92 via-[#071820]/35 to-transparent" />
                  <div className="absolute inset-x-5 bottom-5 sm:inset-x-6 sm:bottom-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-teal-soft">
                      Copilot
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-white/80">
                      Ask anything your role can see — cash, overdue clients, spend spikes, runway.
                    </p>
                    <div className="mt-4 rounded-xl border border-teal/30 bg-teal/20 px-4 py-3 text-sm text-teal-soft backdrop-blur-sm">
                      Collected ₹12.4L · 18 invoices · AR down 9%
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <p className="reveal-item text-[11px] font-semibold uppercase tracking-[0.26em] text-teal">
                Intelligence
              </p>
              <h2 className="reveal-item mt-3 font-display text-[clamp(1.9rem,3.8vw,2.9rem)] font-bold leading-[1.08] tracking-[-0.03em] text-navy">
                Trusted answers — scoped to every role.
              </h2>
              <p className="reveal-item mt-4 text-base leading-relaxed text-slate-600">
                Copilot, collections assistant, health, forecasting, and reports — AI as a layer
                across finance, never a separate tool that leaks data.
              </p>
              <ul className="mt-8 space-y-5">
                {[
                  {
                    title: "Permission engine",
                    body: "Every answer respects org isolation and role scopes.",
                  },
                  {
                    title: "Live books context",
                    body: "Grounded in invoices, cash events, and verified payments.",
                  },
                  {
                    title: "Board-ready output",
                    body: "Summaries and reports finance can send without reformatting.",
                  },
                ].map((item) => (
                  <li key={item.title} className="reveal-item flex gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-teal/12 text-teal">
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                    </span>
                    <div>
                      <p className="font-semibold text-navy">{item.title}</p>
                      <p className="mt-0.5 text-sm text-slate-500">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* STORIES */}
        {testimonials.length ? (
          <section
            id="stories"
            className="reveal-section scroll-mt-24 border-y border-line bg-white px-5 py-14 sm:px-8 sm:py-24 lg:py-28"
          >
            <div className="mx-auto max-w-7xl">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-2xl">
                  <p className="reveal-item text-[11px] font-semibold uppercase tracking-[0.26em] text-teal">
                    Customer stories
                  </p>
                  <h2 className="reveal-item mt-3 font-display text-[clamp(1.55rem,6vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-navy">
                    The trusted choice for finance teams that ship.
                  </h2>
                </div>
              </div>

              <div className="mt-8 grid gap-4 sm:mt-12 sm:gap-5 md:grid-cols-2">
                {testimonials.map((item, index) => (
                  <figure
                    key={item.name}
                    className="reveal-item flex flex-col justify-between rounded-[22px] border border-line bg-canvas/80 p-5 sm:rounded-[24px] sm:p-8"
                  >
                    <div>
                      <div className="flex gap-0.5 text-teal" aria-label="5 star rating">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden />
                        ))}
                      </div>
                      <blockquote className="mt-5 font-display text-[1.15rem] font-semibold leading-snug tracking-tight text-navy sm:text-2xl">
                        “{item.quote}”
                      </blockquote>
                    </div>
                    <figcaption className="mt-8 flex items-center gap-3 border-t border-line pt-5">
                      {TESTIMONIAL_AVATARS[item.name] ? (
                        <Image
                          src={TESTIMONIAL_AVATARS[item.name]}
                          alt=""
                          width={44}
                          height={44}
                          className="h-11 w-11 rounded-full object-cover"
                        />
                      ) : (
                        <span
                          className="grid h-11 w-11 place-items-center rounded-full bg-navy font-display text-sm font-bold text-white"
                          aria-hidden
                        >
                          {item.name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")}
                        </span>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-navy">{item.name}</p>
                        <p className="text-sm text-slate-500">{item.role}</p>
                      </div>
                      {index === 0 ? (
                        <span className="ml-auto hidden text-[11px] font-semibold uppercase tracking-wide text-slate-400 sm:inline">
                          Lattice
                        </span>
                      ) : (
                        <span className="ml-auto hidden text-[11px] font-semibold uppercase tracking-wide text-slate-400 sm:inline">
                          Harbor
                        </span>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* FINAL CTA */}
        <section className="reveal-section px-5 py-14 sm:px-8 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="reveal-item relative overflow-hidden rounded-[22px] bg-[#071820] px-5 py-12 text-center text-white sm:rounded-[28px] sm:px-14 sm:py-16">
              <Image
                src="/images/landing/cta.jpg"
                alt=""
                fill
                sizes="100vw"
                className="object-cover opacity-35"
              />
              <div className="pointer-events-none absolute inset-0 bg-[#071820]/72" />
              <div className="pointer-events-none absolute -left-20 top-0 h-56 w-56 rounded-full bg-teal/25 blur-3xl" />
              <div className="pointer-events-none absolute -right-16 bottom-0 h-48 w-48 rounded-full bg-teal-soft/15 blur-3xl" />
              <div className="relative mx-auto max-w-2xl">
                <h2 className="font-display text-[clamp(1.75rem,5vw,3.3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
                  Ready to get started?
                </h2>
                <p className="mt-4 text-[0.98rem] text-white/60 sm:text-base">
                  Open a demo workspace in seconds. Explore collections, cash, and copilots with
                  synthetic data you can reset anytime.
                </p>
                <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link
                    href="/signup"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-teal-deep"
                  >
                    Start now
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-center text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    Contact sales
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="overflow-hidden bg-[#071820] text-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 pb-10 pt-12 sm:gap-12 sm:px-8 sm:pb-12 sm:pt-16 lg:grid-cols-[1.15fr_1.85fr] lg:gap-14">
            <div className="reveal-item min-w-0">
              <p className="font-display text-lg font-bold">
                Cash<span className="text-teal-soft">mind</span>
              </p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/50">
                AI financial operations — cash, collections, and role-aware intelligence for teams
                that outgrew spreadsheets.
              </p>
              <form
                onSubmit={onHeroSubmit}
                className="mt-6 flex w-full max-w-md flex-col gap-2.5 sm:max-w-sm sm:flex-row sm:items-stretch"
              >
                <label className="sr-only" htmlFor="footer-email">
                  Work email
                </label>
                <input
                  id="footer-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="Work email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="box-border h-12 w-full min-w-0 rounded-xl border border-white/12 bg-white/5 px-4 text-sm leading-normal text-white placeholder:text-white/40 outline-none transition focus:border-teal/50 focus:ring-4 focus:ring-teal/20 sm:min-w-0 sm:flex-1"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="box-border inline-flex h-12 w-full shrink-0 items-center justify-center rounded-xl bg-teal px-5 text-sm font-semibold leading-normal text-white transition hover:bg-teal-deep disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
                >
                  {sending ? "Sending…" : "Join"}
                </button>
              </form>
            </div>

            <div className="reveal-item grid grid-cols-2 gap-x-4 gap-y-8 min-[480px]:gap-x-6 sm:grid-cols-4 sm:gap-8">
              {[
                {
                  title: "Product",
                  items: [
                    { label: "Overview", href: "#product" },
                    { label: "Collections", href: "#collections" },
                    { label: "Intelligence", href: "#intelligence" },
                  ],
                },
                {
                  title: "Solutions",
                  items: [
                    { label: "Cashflow", href: "#product" },
                    { label: "Reminders", href: "#collections" },
                    { label: "Reports", href: "#intelligence" },
                  ],
                },
                {
                  title: "Resources",
                  items: [
                    { label: "Stories", href: "#stories" },
                    { label: "Sign in", href: "/login" },
                    { label: "Sign up", href: "/signup" },
                  ],
                },
                {
                  title: "Company",
                  items: [
                    { label: "Get started", href: "/signup" },
                    { label: "Login", href: "/login" },
                  ],
                },
              ].map((col) => (
                <div key={col.title} className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">
                    {col.title}
                  </p>
                  <ul className="mt-4 space-y-2.5">
                    {col.items.map((item) =>
                      item.href.startsWith("#") ? (
                        <li key={item.label}>
                          <NavAnchor
                            href={item.href as `#${string}`}
                            className="text-sm text-white/55 transition hover:text-white"
                          >
                            {item.label}
                          </NavAnchor>
                        </li>
                      ) : (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            className="text-sm text-white/55 transition hover:text-white"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <p className="reveal-item mx-auto max-w-7xl border-t border-white/10 px-5 py-5 text-xs text-white/35 sm:px-8">
            © 2026 Cashmind. Not a regulated banking product.
          </p>

          <div className="pointer-events-none relative overflow-hidden select-none px-2">
            <p
              aria-hidden
              className="footer-wordmark mx-auto w-full text-center font-display text-[clamp(2.8rem,16vw,12rem)] font-bold uppercase leading-none tracking-[-0.06em] text-white/[0.04]"
            >
              Cashmind
            </p>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  );
}
