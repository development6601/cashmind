"use client";

import { homeFor } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

/** Renders children only for signed-out visitors; signed-in users go to their dashboard. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted || !session) return;
    router.replace(homeFor(session.role));
  }, [mounted, session, router]);

  if (!mounted || session) {
    return <div className="min-h-screen bg-[#f7f8fa]" aria-hidden />;
  }

  return children;
}
