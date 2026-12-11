"use client";

import seedJson from "@/data/demo.json";
import {
  ensureDailyBudgetActivity,
  ensureRecentDemoActivity,
  ensureRollingDemoMonths,
} from "@/lib/demo-calendar";
import type { DemoState } from "@/types/demo";
import { useSyncExternalStore } from "react";

export const SEED = seedJson as DemoState;
const DATA_KEY = "cashmind_demo_v1";

let cache: DemoState | null = null;
const listeners = new Set<() => void>();

function cloneSeed(): DemoState {
  return structuredClone(SEED);
}

function persist(state: DemoState) {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state));
  } catch {
    // Private mode can block storage. The in-memory copy still works for this tab.
  }
}

function applyDemoFreshness(state: DemoState): DemoState {
  const rolled = ensureRollingDemoMonths(state);
  const pulsed = ensureDailyBudgetActivity(state);
  const recent = ensureRecentDemoActivity(state);
  if (rolled || pulsed || recent) persist(state);
  return state;
}

function readStorage(): DemoState {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) {
      const fresh = applyDemoFreshness(cloneSeed());
      persist(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as DemoState;
    if (!parsed || parsed.schemaVersion !== SEED.schemaVersion) {
      const fresh = applyDemoFreshness(cloneSeed());
      persist(fresh);
      return fresh;
    }
    return applyDemoFreshness(parsed);
  } catch {
    return applyDemoFreshness(cloneSeed());
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

function refreshDemoFreshnessIfNeeded() {
  if (typeof window === "undefined") return;
  if (!cache) {
    cache = readStorage();
    return;
  }
  const draft = structuredClone(cache);
  const rolled = ensureRollingDemoMonths(draft);
  const pulsed = ensureDailyBudgetActivity(draft);
  const recent = ensureRecentDemoActivity(draft);
  if (rolled || pulsed || recent) {
    cache = draft;
    persist(draft);
    emit();
  }
}

export function subscribeDemo(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDemoSnapshot(): DemoState {
  if (typeof window === "undefined") return SEED;
  if (!cache) cache = readStorage();
  return cache;
}

export function getDemoServerSnapshot(): DemoState {
  return SEED;
}

export function updateDemo(mutator: (draft: DemoState) => void) {
  const draft = structuredClone(getDemoSnapshot());
  mutator(draft);
  ensureRollingDemoMonths(draft);
  ensureDailyBudgetActivity(draft);
  ensureRecentDemoActivity(draft);
  cache = draft;
  persist(draft);
  emit();
}

export function resetDemo() {
  cache = applyDemoFreshness(cloneSeed());
  persist(cache);
  emit();
}

export function useDemoState() {
  return useSyncExternalStore(subscribeDemo, getDemoSnapshot, getDemoServerSnapshot);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === DATA_KEY) {
      cache = null;
      emit();
    }
  });
  window.addEventListener("focus", refreshDemoFreshnessIfNeeded);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshDemoFreshnessIfNeeded();
  });
}
