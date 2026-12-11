"use client";

import { AuthShell } from "@/components/auth/AuthShell";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { OnboardingFields } from "@/components/pages/settings";
import { acceptInvite } from "@/lib/actions";
import {
  TWO_FACTOR_CODE,
  confirmTwoFactor,
  requestPasswordReset,
  resetPassword,
  verifyCurrentEmail,
} from "@/lib/auth";
import { useDemoState } from "@/lib/demo-store";
import { useSession } from "@/lib/session";
import { toastSuccess } from "@/lib/toast-store";
import {
  type FieldErrors,
  validateForgotPassword,
  validateInviteAccept,
  validateResetPassword,
  validateTwoFactorCode,
} from "@/lib/validation";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validateForgotPassword(email);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setError("Please fix the highlighted fields.");
      setMessage(null);
      setToken(null);
      return;
    }
    const result = requestPasswordReset(email);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors({ email: result.error });
      return;
    }
    setError(null);
    setFieldErrors({});
    setMessage(result.message);
    setToken(result.token);
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the work email on the account."
      footer={<Link href="/login" className="font-semibold text-navy">Back to sign in</Link>}
    >
      <form className="space-y-4" noValidate onSubmit={onSubmit}>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {message ? <Alert tone="success" title="Check this page">{message}</Alert> : null}
        <Input
          label="Work email"
          name="email"
          type="email"
          value={email}
          error={fieldErrors.email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (fieldErrors.email) setFieldErrors({});
          }}
        />
        <Button type="submit" className="w-full">Create reset link</Button>
        {token ? (
          <Link href={`/reset-password?token=${token}`} className="block text-sm font-semibold text-teal">
            Open reset page
          </Link>
        ) : null}
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      setError("Open this page from the reset link.");
      return;
    }
    const nextErrors = validateResetPassword(password);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setError("Please fix the highlighted fields.");
      return;
    }
    const message = resetPassword(token, password);
    if (message) {
      setError(message);
      setFieldErrors({ password: message });
      return;
    }
    router.push("/login");
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use at least 8 characters, one uppercase letter, and one number."
      footer={<Link href="/login" className="font-semibold text-navy">Back to sign in</Link>}
    >
      <form className="space-y-4" noValidate onSubmit={onSubmit}>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {!token ? <Alert tone="info">Open this page from the reset link.</Alert> : null}
        <Input
          label="New password"
          name="password"
          type="password"
          value={password}
          error={fieldErrors.password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (fieldErrors.password) setFieldErrors({});
          }}
        />
        <Button type="submit" className="w-full">Update password</Button>
      </form>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const session = useSession();
  const state = useDemoState();
  const router = useRouter();
  const user = state.users.find((item) => item.id === session?.id);

  return (
    <AuthShell
      title="Verify your email"
      subtitle={user ? `We would send a link to ${user.email}.` : "Sign in to verify an account."}
      footer={<Link href="/login" className="font-semibold text-navy">Back to sign in</Link>}
    >
      <div className="space-y-4">
        <Alert tone="info" title="Demo verification">
          No email is sent. Marking it verified is enough to continue, and that flag stays after refresh.
        </Alert>
        {user?.emailVerified ? <Alert tone="success">This email is already verified.</Alert> : null}
        <Button
          className="w-full"
          onClick={() => {
            if (!session) {
              router.push("/login");
              return;
            }
            verifyCurrentEmail();
            router.push(user?.needsOnboarding ? "/onboarding" : "/app");
          }}
        >
          I have verified this email
        </Button>
      </div>
    </AuthShell>
  );
}

export function TwoFactorPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validateTwoFactorCode(code);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setError("Please fix the highlighted fields.");
      return;
    }
    const result = confirmTwoFactor(code);
    if (!result.ok) {
      setError(result.error ?? "Try again.");
      setFieldErrors(result.fieldErrors ?? { code: result.error ?? "Try again." });
      return;
    }
    const name = result.user?.name?.split(" ")[0];
    toastSuccess(
      "Welcome back to Cashmind",
      name ? `Good to see you, ${name}. Your workspace is ready.` : "Your workspace is ready.",
    );
    router.push(result.next ?? "/app");
  }

  return (
    <AuthShell
      title="Two-factor code"
      subtitle="Enter the 6 digit code from your authenticator app."
      footer={<Link href="/login" className="font-semibold text-navy">Back to sign in</Link>}
    >
      <form className="space-y-4" noValidate onSubmit={onSubmit}>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {process.env.NEXT_PUBLIC_SHOW_DEMO_2FA_CODE === "true" ? (
          <Alert tone="info" title="Demo code">{TWO_FACTOR_CODE}</Alert>
        ) : null}
        <Input
          label="Code"
          name="code"
          inputMode="numeric"
          value={code}
          error={fieldErrors.code}
          onChange={(event) => {
            setCode(event.target.value);
            if (fieldErrors.code) setFieldErrors({});
          }}
        />
        <Button type="submit" className="w-full">Continue</Button>
      </form>
    </AuthShell>
  );
}

export function OnboardingPage() {
  return (
    <AuthShell
      title="Set up the company"
      subtitle="Name the workspace. You can invite people later from Team."
      footer={<Link href="/" className="font-semibold text-navy">Home</Link>}
    >
      <OnboardingFields />
    </AuthShell>
  );
}

export function InvitePage() {
  const params = useParams<{ code: string }>();
  const state = useDemoState();
  const session = useSession();
  const router = useRouter();
  const invite = state.invites.find((item) => item.code.toLowerCase() === params.code.toLowerCase());
  const org = state.organizations.find((item) => item.id === invite?.organizationId);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function join(event: FormEvent) {
    event.preventDefault();
    if (!session) {
      const nextErrors = validateInviteAccept({ name, password });
      setFieldErrors(nextErrors);
      if (Object.keys(nextErrors).length) {
        setError("Please fix the highlighted fields.");
        return;
      }
    }
    const message = acceptInvite(params.code, session ? undefined : { name, password });
    if (message) {
      setError(message);
      return;
    }
    router.push("/app");
  }

  return (
    <AuthShell
      title={invite ? `Join ${org?.name ?? "the workspace"}` : "Invite"}
      subtitle={invite ? `${invite.email} is invited as ${invite.role}.` : "This invite link is not active."}
      footer={<Link href="/login" className="font-semibold text-navy">Sign in</Link>}
    >
      {!invite || invite.status !== "pending" ? (
        <Alert tone="error">This invite is missing or already used.</Alert>
      ) : (
        <form className="space-y-4" noValidate onSubmit={join}>
          {error ? <Alert tone="error">{error}</Alert> : null}
          {session ? (
            <Alert tone="info">You are signed in as {session.email}. Accepting adds this workspace to your account.</Alert>
          ) : (
            <>
              <Input
                label="Your name"
                name="name"
                value={name}
                error={fieldErrors.name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (fieldErrors.name) setFieldErrors((current) => ({ ...current, name: "" }));
                }}
              />
              <Input
                label="Password"
                name="password"
                type="password"
                value={password}
                error={fieldErrors.password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (fieldErrors.password) setFieldErrors((current) => ({ ...current, password: "" }));
                }}
              />
            </>
          )}
          <Button type="submit" className="w-full">Accept invite</Button>
        </form>
      )}
    </AuthShell>
  );
}
