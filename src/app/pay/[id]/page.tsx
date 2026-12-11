import type { Metadata } from "next";
import { PayPage } from "@/components/pages/billing";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Pay invoice" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <PayPage />
    </Suspense>
  );
}
