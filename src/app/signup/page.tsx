import { AuthShell } from "@/components/auth/AuthShell";
import { GuestOnly } from "@/components/auth/GuestOnly";
import { SignupForm } from "@/components/auth/SignupForm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Cashmind account and demo workspace.",
};

export default function SignupPage() {
  return (
    <GuestOnly>
      <AuthShell
        title="Create Account"
        subtitle="Enter your details to create your Cashmind workspace"
        showcaseHeadline="Effortlessly manage your team and finances."
        showcaseSubtext="Create your account to open a finance workspace and manage invoices, collections, and cash flow."
        footer={
          <p>
            Already Have An Account?{" "}
            <Link href="/login" className="font-semibold text-teal transition hover:text-teal-deep">
              Log In.
            </Link>
          </p>
        }
      >
        <Suspense fallback={null}>
          <SignupForm />
        </Suspense>
      </AuthShell>
    </GuestOnly>
  );
}
