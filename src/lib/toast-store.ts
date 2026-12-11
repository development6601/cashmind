"use client";

import { useSyncExternalStore } from "react";

export type ToastTone = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  createdAt: number;
}

const listeners = new Set<() => void>();
let toasts: ToastItem[] = [];
const timers = new Map<string, number>();

function emit() {
  listeners.forEach((listener) => listener());
}

function uid() {
  return `toast_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getToasts() {
  return toasts;
}

export function subscribeToasts(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function dismissToast(id: string) {
  const timer = timers.get(id);
  if (timer) {
    window.clearTimeout(timer);
    timers.delete(id);
  }
  toasts = toasts.filter((item) => item.id !== id);
  emit();
}

export function toast(input: {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}) {
  if (typeof window === "undefined") return;
  const id = uid();
  const item: ToastItem = {
    id,
    title: input.title,
    description: input.description,
    tone: input.tone ?? "success",
    createdAt: Date.now(),
  };
  toasts = [item, ...toasts].slice(0, 4);
  emit();

  const duration = input.durationMs ?? (input.tone === "error" ? 5200 : 3800);
  const timer = window.setTimeout(() => dismissToast(id), duration);
  timers.set(id, timer);
  return id;
}

export function toastSuccess(title: string, description?: string) {
  return toast({ title, description, tone: "success" });
}

export function toastError(title: string, description?: string) {
  return toast({ title, description, tone: "error" });
}

export function toastInfo(title: string, description?: string) {
  return toast({ title, description, tone: "info" });
}

const EMPTY_TOASTS: ToastItem[] = [];

export function getServerToasts() {
  return EMPTY_TOASTS;
}

export function useToasts() {
  return useSyncExternalStore(subscribeToasts, getToasts, getServerToasts);
}
