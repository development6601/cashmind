"use client";

import type { SessionUser } from "@/types";
import { useSyncExternalStore } from "react";

const SESSION_KEY = "cashmind_session";

let cache: SessionUser | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function read(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionUser;
    localStorage.setItem(SESSION_KEY, JSON.stringify(parsed));
    return parsed;
  } catch {
    return null;
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  if (!loaded) {
    loaded = true;
    cache = read();
  }
  return cache;
}

export function getServerSession(): SessionUser | null {
  return null;
}

export function setSession(session: SessionUser) {
  cache = session;
  loaded = true;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  emit();
}

export function clearSession() {
  cache = null;
  loaded = true;
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  emit();
}

export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession, getServerSession);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === SESSION_KEY) {
      loaded = false;
      emit();
    }
  });
}
