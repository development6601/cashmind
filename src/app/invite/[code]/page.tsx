import type { Metadata } from "next";
import { InvitePage } from "@/components/pages/access";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Invitation" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <InvitePage />
    </Suspense>
  );
}
