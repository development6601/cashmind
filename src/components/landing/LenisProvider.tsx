"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type LenisContextValue = {
  scrollToSection: (hash: string) => void;
};

const LenisContext = createContext<LenisContextValue | null>(null);

function easeOutExpo(t: number) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function LenisProvider({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      smoothWheel: true,
      touchMultiplier: 1.4,
      easing: easeOutExpo,
    });

    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(ticker);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, []);

  const scrollToSection = useCallback((hash: string) => {
    const id = hash.replace("#", "");
    const target = document.getElementById(id);
    const lenis = lenisRef.current;

    if (!target) return;

    const navOffset = 88;

    if (lenis) {
      lenis.scrollTo(target, {
        offset: -navOffset,
        duration: 1.45,
        easing: easeOutExpo,
        onComplete: () => {
          gsap.fromTo(
            target,
            { "--section-glow": 0 },
            {
              "--section-glow": 1,
              duration: 0.35,
              yoyo: true,
              repeat: 1,
              ease: "power2.out",
            },
          );

          gsap.fromTo(
            target,
            { filter: "brightness(1)" },
            {
              filter: "brightness(1.12)",
              duration: 0.28,
              yoyo: true,
              repeat: 1,
              ease: "power1.inOut",
              clearProps: "filter",
            },
          );
        },
      });
      return;
    }

    const top = target.getBoundingClientRect().top + window.scrollY - navOffset;
    window.scrollTo({ top, behavior: "smooth" });
  }, []);

  const value = useMemo(() => ({ scrollToSection }), [scrollToSection]);

  return <LenisContext.Provider value={value}>{children}</LenisContext.Provider>;
}

export function useLenisScroll() {
  const ctx = useContext(LenisContext);
  if (!ctx) {
    return {
      scrollToSection: (hash: string) => {
        const id = hash.replace("#", "");
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    };
  }
  return ctx;
}
