"use client";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { loginWithPassword } from "@/lib/auth";
import { toastInfo, toastSuccess } from "@/lib/toast-store";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function LoginForm({ portal = "workspace" }: { portal?: "workspace" | "admin" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function signIn(nextEmail: string, nextPassword: string) {
    setLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      const result = await loginWithPassword(nextEmail, nextPassword, portal);
      if (!result.ok) {
        setError(result.error ?? "Unable to sign in.");
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      const name = result.user?.name?.split(" ")[0];
      if (result.next === "/two-factor") {
        toastInfo("Two-factor required", "Enter your verification code to finish signing in.");
      } else if (portal === "admin") {
        toastSuccess("Welcome back", name ? `${name}, you are in the platform console.` : "You are in the platform console.");
      } else {
        toastSuccess(
          "Welcome back to Cashmind",
          name ? `Good to see you, ${name}. Your workspace is ready.` : "Your workspace is ready.",
        );
      }
      router.push(result.next ?? "/app");
    } catch {
      setError("Something went wrong while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void signIn(email, password);
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      {error ? (
        <Alert tone="error" title="Sign in failed">
          {error}
        </Alert>
      ) : null}

      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldErrors.email}
      />

      <label className="block space-y-1.5" htmlFor="password">
        <span className="text-sm font-medium text-ink">Password</span>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            className={`h-11 w-full rounded-xl border bg-white px-3.5 pr-11 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:ring-4 ${
              fieldErrors.password
                ? "border-rose-400 focus:border-rose-400 focus:ring-rose-100"
                : "border-line focus:border-teal focus:ring-teal/15"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 transition hover:text-navy"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {fieldErrors.password ? (
          <span className="block text-xs text-rose-600">{fieldErrors.password}</span>
        ) : null}
      </label>

      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="h-4 w-4 rounded border-line text-teal accent-teal"
          />
          Remember Me
        </label>
        <Link href="/forgot-password" className="font-medium text-teal transition hover:text-teal-deep">
          Forgot Your Password?
        </Link>
      </div>

      <Button type="submit" className="w-full" loading={loading}>
        Log In
      </Button>
    </form>
  );
}
