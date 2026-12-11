"use client";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { signupWithPassword } from "@/lib/auth";
import { Eye, EyeOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";

export function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(() => searchParams.get("email")?.trim() ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    try {
      const result = await signupWithPassword({
        name,
        email,
        password,
        confirmPassword,
      });

      if (!result.ok) {
        setError(result.error ?? "Unable to create account.");
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      router.push(result.next ?? "/verify-email");
    } catch {
      setError("Something went wrong while creating your account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit} noValidate>
      {error ? (
        <Alert tone="error" title="Sign up failed">
          {error}
        </Alert>
      ) : null}

      <Input
        label="Full name"
        name="name"
        autoComplete="name"
        placeholder="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fieldErrors.name}
      />

      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldErrors.email}
      />

      <PasswordField
        id="password"
        label="Password"
        name="password"
        autoComplete="new-password"
        placeholder="Min. 8 chars, 1 uppercase, 1 number"
        value={password}
        onChange={setPassword}
        error={fieldErrors.password}
        show={showPassword}
        onToggle={() => setShowPassword((v) => !v)}
      />

      <PasswordField
        id="confirmPassword"
        label="Confirm password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Repeat password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        error={fieldErrors.confirmPassword}
        show={showPassword}
        onToggle={() => setShowPassword((v) => !v)}
      />

      <Button type="submit" className="w-full" loading={loading}>
        Register Now
      </Button>
    </form>
  );
}

function PasswordField({
  id,
  label,
  name,
  autoComplete,
  placeholder,
  value,
  onChange,
  error,
  show,
  onToggle,
}: {
  id: string;
  label: string;
  name: string;
  autoComplete: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  show: boolean;
  onToggle: () => void;
}) {
  return (
    <label className="block space-y-1.5" htmlFor={id}>
      <span className="text-sm font-medium text-ink">{label}</span>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className={`h-11 w-full rounded-xl border bg-white px-3.5 pr-11 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:ring-4 ${
            error
              ? "border-rose-400 focus:border-rose-400 focus:ring-rose-100"
              : "border-line focus:border-teal focus:ring-teal/15"
          }`}
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 transition hover:text-navy"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error ? <span className="block text-xs text-rose-600">{error}</span> : null}
    </label>
  );
}

