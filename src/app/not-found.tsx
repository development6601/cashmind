import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-navy text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-teal/30 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.18) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <div className="relative px-5 py-8 sm:px-8">
        <Logo light />
      </div>

      <div className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 pb-24 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-soft">Error 404</p>
        <h1 className="mt-4 font-display text-5xl font-bold tracking-tight sm:text-6xl">
          This route flew off the ledger.
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-white/65">
          The page you requested does not exist in Cashmind — or it has not been built in this
          frontend phase yet.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/">
            <Button>Back to landing</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/15">
              Sign in
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
