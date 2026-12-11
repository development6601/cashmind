import { AuthShell } from "@/components/auth/AuthShell";
import { GuestOnly } from "@/components/auth/GuestOnly";
import { LoginForm } from "@/components/auth/LoginForm";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Platform sign in" };

export default function AdminLoginPage() {
  return (
    <GuestOnly>
      <AuthShell
        title="Platform Sign In"
        subtitle="Super admin access for every company on Cashmind"
        showcaseHeadline="Operate the Cashmind platform with confidence."
        showcaseSubtext="Sign in to manage companies, plans, and support across every tenant workspace."
        footer={
          <p>
            Looking for a company workspace?{" "}
            <Link href="/login" className="font-semibold text-teal transition hover:text-teal-deep">
              Company Log In.
            </Link>
          </p>
        }
      >
        <LoginForm portal="admin" />
      </AuthShell>
    </GuestOnly>
  );
}
