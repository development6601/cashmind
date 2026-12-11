"use client";

import { useEffect, useRef } from "react";
import createGlobe from "cobe";
import { cn } from "@/lib/utils";

/** Finance hubs — sized so the larger dots read as live nodes */
const MARKERS: { location: [number, number]; size: number }[] = [
  { location: [19.08, 72.88], size: 0.08 },
  { location: [51.51, -0.13], size: 0.06 },
  { location: [40.71, -74.01], size: 0.06 },
  { location: [37.77, -122.42], size: 0.05 },
  { location: [1.35, 103.82], size: 0.05 },
  { location: [25.2, 55.27], size: 0.05 },
  { location: [35.68, 139.65], size: 0.045 },
  { location: [-33.87, 151.21], size: 0.04 },
  { location: [-23.55, -46.63], size: 0.04 },
];

/**
 * Native hero globe (cobe, MIT).
 * Drag / swipe to rotate. Auto-spins when idle.
 */
export function HeroVisual({ variant = "inline" }: { variant?: "inline" | "stage" }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stage = variant === "stage";

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let size = 0;
    let phi = 4.55;
    let theta = 0.22;
    let pointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let startPhi = phi;
    let startTheta = theta;
    let frame = 0;
    let raf = 0;

    const resolveSize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (stage) {
        return Math.round(Math.max(w * 0.92, h * 0.92, 520));
      }
      return Math.round(Math.max(w, 280));
    };

    size = resolveSize();

    const globe = createGlobe(canvas, {
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      width: size * 2,
      height: size * 2,
      phi,
      theta,
      dark: 1,
      diffuse: 1.45,
      mapSamples: 18000,
      mapBrightness: 5.5,
      baseColor: [0.07, 0.14, 0.2],
      markerColor: [0.55, 0.86, 0.9],
      glowColor: [0.1, 0.34, 0.42],
      markers: MARKERS,
      arcColor: [0.49, 0.78, 0.83],
      arcWidth: 0.45,
      arcHeight: 0.28,
      arcs: [
        { from: [19.08, 72.88], to: [51.51, -0.13] },
        { from: [51.51, -0.13], to: [40.71, -74.01] },
        { from: [40.71, -74.01], to: [37.77, -122.42] },
        { from: [1.35, 103.82], to: [35.68, 139.65] },
        { from: [25.2, 55.27], to: [19.08, 72.88] },
      ],
    });

    const tick = () => {
      if (pointerId === null && !reduce) phi += 0.0026;
      globe.update({
        phi,
        theta,
        width: size * 2,
        height: size * 2,
      });
      raf = window.requestAnimationFrame(tick);
    };
    tick();

    const measure = () => {
      size = resolveSize();
      if (stage) {
        canvas.style.width = `${size}px`;
        canvas.style.height = `${size}px`;
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);

    const onDown = (event: PointerEvent) => {
      // Only primary button / touch
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startPhi = phi;
      startTheta = theta;
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
    };

    const onUp = (event: PointerEvent) => {
      if (pointerId === null || event.pointerId !== pointerId) return;
      pointerId = null;
      canvas.style.cursor = "grab";
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        /* already released */
      }
    };

    const onMove = (event: PointerEvent) => {
      if (pointerId === null || event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      // Horizontal drag spins the globe; vertical tips it slightly
      phi = startPhi + dx / 180;
      theta = Math.max(-0.45, Math.min(0.55, startTheta + dy / 320));
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("lostpointercapture", onUp);

    const stagePose = "translate(-46%, -50%)";
    canvas.style.opacity = "0";
    canvas.style.transform = stage ? `${stagePose} scale(0.94)` : "scale(0.94)";
    frame = window.requestAnimationFrame(() => {
      canvas.style.transition = reduce
        ? "none"
        : "opacity 1.15s ease, transform 1.25s cubic-bezier(0.22, 1, 0.36, 1)";
      canvas.style.opacity = "1";
      canvas.style.transform = stage ? `${stagePose} scale(1)` : "scale(1)";
      // Drop transition after entrance so drag never fights CSS transform
      window.setTimeout(() => {
        canvas.style.transition = "none";
      }, reduce ? 0 : 1300);
    });

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(raf);
      ro.disconnect();
      globe.destroy();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("lostpointercapture", onUp);
    };
  }, [stage]);

  return (
    <div
      ref={wrapRef}
      className={cn(
        "relative",
        stage ? "h-full w-full" : "mx-auto aspect-square w-full max-w-[380px] sm:max-w-[440px]",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute rounded-full bg-teal/25 blur-[100px]",
          stage
            ? "left-[28%] top-1/2 h-[55%] w-[55%] -translate-y-1/2"
            : "left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2",
        )}
      />
      <canvas
        ref={canvasRef}
        aria-label="Cashmind global finance network — drag to rotate"
        className={cn(
          "pointer-events-auto cursor-grab touch-none select-none",
          stage
            ? "absolute left-1/2 top-1/2 aspect-square max-w-none"
            : "absolute inset-0 h-full w-full",
        )}
      />
    </div>
  );
}
