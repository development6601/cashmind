"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearSession, getSession } from "@/lib/session";
import { toastSuccess } from "@/lib/toast-store";
import type { SessionUser } from "@/types";
import { cn } from "@/lib/utils";
import { NavAnchor } from "@/components/landing/NavAnchor";
import { Logo } from "@/components/brand/Logo";
import { Menu, X } from "lucide-react";

const links = [
  { href: "#product" as const, label: "Product" },
  { href: "#collections" as const, label: "Collections" },
  { href: "#intelligence" as const, label: "Intelligence" },
  { href: "#stories" as const, label: "Stories" },
];

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [active, setActive] = useState<string>("");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setUser(getSession());

    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 18);

      const hero = document.querySelector(".hero-shell") as HTMLElement | null;
      setPastHero(hero ? y > hero.offsetHeight - 80 : y > 420);

      const sections = links
        .map((l) => document.getElementById(l.href.slice(1)))
        .filter(Boolean) as HTMLElement[];

      const marker = y + window.innerHeight * 0.35;
      let current = "";
      for (const section of sections) {
        if (section.offsetTop <= marker) current = `#${section.id}`;
      }
      setActive(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const light = !pastHero && !open;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 px-3 transition-all duration-300 sm:px-8",
        scrolled || open ? "py-2.5" : "py-3 sm:py-4",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-12 max-w-[92rem] items-center justify-between gap-2 rounded-2xl px-2 transition-all duration-300 sm:h-14 sm:gap-3 sm:px-5 lg:px-6",
          scrolled || open
            ? pastHero || open
              ? "border border-line/90 bg-white/92 shadow-[0_16px_40px_-28px_rgba(15,44,68,0.45)] backdrop-blur-xl"
              : "border border-white/10 bg-[#0c2430]/78 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.55)] backdrop-blur-xl"
            : "border border-transparent bg-transparent",
        )}
      >
        <Logo
          light={light}
          className="min-w-0 shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/40"
        />

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {links.map((link) => (
            <NavAnchor
              key={link.href}
              href={link.href}
              className={cn(
                "relative rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors duration-300",
                light
                  ? active === link.href
                    ? "text-white"
                    : "text-white/60 hover:text-white"
                  : active === link.href
                    ? "text-navy"
                    : "text-slate-500 hover:text-navy",
              )}
            >
              {link.label}
              <span
                className={cn(
                  "absolute inset-x-3 -bottom-0.5 h-px origin-left bg-teal transition-transform duration-300",
                  active === link.href ? "scale-x-100" : "scale-x-0",
                )}
              />
            </NavAnchor>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
          {user ? (
            <button
              type="button"
              onClick={() => {
                clearSession();
                setUser(null);
                toastSuccess("Signed out", "You have been logged out successfully.");
              }}
              className={cn(
                "hidden rounded-lg px-3 py-2 text-[13px] font-semibold transition sm:inline",
                light ? "text-white/65 hover:text-white" : "text-slate-500 hover:text-navy",
              )}
            >
              Log out
            </button>
          ) : (
            <Link
              href="/login"
              className={cn(
                "hidden rounded-lg px-3 py-2 text-[13px] font-semibold transition sm:inline",
                light ? "text-white/65 hover:text-white" : "text-slate-500 hover:text-navy",
              )}
            >
              Sign in
            </Link>
          )}
          <Link
            href="/signup"
            className={cn(
              "whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[12px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/40 sm:px-4 sm:py-2 sm:text-[13px]",
              light
                ? "bg-teal text-white hover:bg-teal-deep"
                : "bg-navy text-white hover:bg-navy-soft",
            )}
          >
            <span className="sm:hidden">Try free</span>
            <span className="hidden sm:inline">Try for free</span>
          </Link>
          <button
            type="button"
            className={cn(
              "grid h-9 w-9 place-items-center rounded-xl sm:h-10 sm:w-10 lg:hidden",
              light ? "text-white" : "text-navy",
            )}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="mx-auto mt-2 max-w-7xl lg:hidden">
          <div className="rounded-3xl border border-line bg-white p-4 shadow-[0_24px_60px_-30px_rgba(15,44,68,0.4)]">
            <div className="flex flex-col gap-1">
              {links.map((link) => (
                <NavAnchor
                  key={link.href}
                  href={link.href}
                  onNavigate={() => setOpen(false)}
                  className="rounded-2xl px-4 py-3.5 text-sm font-medium text-slate-600 transition hover:bg-mist hover:text-navy"
                >
                  {link.label}
                </NavAnchor>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <Link
                href="/login"
                className="rounded-xl border border-line px-4 py-3 text-center text-sm font-semibold text-navy"
                onClick={() => setOpen(false)}
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-xl bg-teal px-4 py-3 text-center text-sm font-semibold text-white"
                onClick={() => setOpen(false)}
              >
                Start free
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
