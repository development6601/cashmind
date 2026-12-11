"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Session-scoped set of pages that already finished their first load.
 * Key = pathname + data key (org, entity id, filters that change content).
 */
const warmedPages = new Set<string>();

export function pageWarmKey(pathname: string | null | undefined, resetKey?: string | number | null) {
  const path = (pathname ?? "").replace(/\/$/, "") || "/";
  const data = resetKey == null || resetKey === "" ? "" : String(resetKey);
  return `${path}::${data}`;
}

export function isPageWarmed(pathname: string | null | undefined, resetKey?: string | number | null) {
  return warmedPages.has(pageWarmKey(pathname, resetKey));
}

export function markPageWarmed(pathname: string | null | undefined, resetKey?: string | number | null) {
  warmedPages.add(pageWarmKey(pathname, resetKey));
}

/**
 * Show a brief skeleton only on the first visit to this page+data key.
 * Revisiting the same page skips the delay. Changing org / entity / period
 * uses a new key and shows the skeleton again (fresh data).
 */
export function usePageReady(baseMs = 0, resetKey?: string | number | null) {
  const pathname = usePathname();
  const delay = baseMs > 0 ? Math.min(baseMs, 420) : 0;
  const key = pageWarmKey(pathname, resetKey);
  const [ready, setReady] = useState(() => delay <= 0 || warmedPages.has(key));

  useEffect(() => {
    if (delay <= 0) {
      warmedPages.add(key);
      setReady(true);
      return;
    }

    if (warmedPages.has(key)) {
      setReady(true);
      return;
    }

    setReady(false);
    const timer = window.setTimeout(() => {
      warmedPages.add(key);
      setReady(true);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [delay, key]);

  return ready;
}
