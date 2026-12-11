import { AuthShowcase } from "@/components/auth/AuthShowcase";
import { Logo } from "@/components/brand/Logo";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  showcaseHeadline,
  showcaseSubtext,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  showcaseHeadline?: string;
  showcaseSubtext?: string;
}) {
  return (
    <div className="min-h-screen bg-[#f7f8fa] text-ink">
      <div className="mx-auto grid min-h-screen w-full max-w-[1440px] lg:h-screen lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:overflow-hidden">
        <section className="relative flex min-h-screen flex-col px-6 py-7 sm:px-10 lg:min-h-0 lg:overflow-y-auto lg:px-12 xl:px-16">
          <div className="flex items-center justify-between">
            <Logo />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-navy lg:hidden"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Home
            </Link>
          </div>

          <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8">
            <div className="mb-7">
              <h1 className="font-display text-[2rem] font-bold tracking-tight text-navy sm:text-[2.25rem]">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-500 sm:text-[15px]">{subtitle}</p>
            </div>

            {children}

            <div className="mt-7 text-sm text-slate-600">{footer}</div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-5 text-xs text-slate-400">
            <p>Copyright © 2026 Cashmind.</p>
            <div className="flex gap-4">
              <Link href="/" className="transition hover:text-navy">
                Privacy Policy
              </Link>
              <Link href="/admin/login" className="transition hover:text-navy">
                Platform admin
              </Link>
            </div>
          </footer>
        </section>

        <div className="hidden h-full p-4 lg:block lg:p-5 xl:p-6">
          <AuthShowcase headline={showcaseHeadline} subtext={showcaseSubtext} />
        </div>
      </div>
    </div>
  );
}
