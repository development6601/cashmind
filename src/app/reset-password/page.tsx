import type { Metadata } from "next";
import { ResetPasswordPage } from "@/components/pages/access";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Reset password" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordPage />
    </Suspense>
  );
}
