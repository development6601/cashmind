import { AuthShell } from "@/components/auth/AuthShell";
import { GuestOnly } from "@/components/auth/GuestOnly";
import { LoginForm } from "@/components/auth/LoginForm";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Cashmind workspace.",
};

export default function LoginPage() {
  return (
    <GuestOnly>
      <AuthShell
        title="Welcome Back"
        subtitle="Enter your email and password to access your account"
        showcaseHeadline="Effortlessly manage your team and finances."
        showcaseSubtext="Log in to access your finance workspace and keep collections, books, and cash flow in one place."
        footer={
          <p>
            Don&apos;t Have An Account?{" "}
            <Link href="/signup" className="font-semibold text-teal transition hover:text-teal-deep">
              Register Now.
            </Link>
          </p>
        }
      >
        <LoginForm />
      </AuthShell>
    </GuestOnly>
  );
}
