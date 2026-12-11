import { getDemoSnapshot, updateDemo } from "@/lib/demo-store";
import { initialsFrom, uid } from "@/lib/format";
import { clearSession, getSession, setSession } from "@/lib/session";
import type { AuthResult, SessionUser, User } from "@/types";
import type { DemoState } from "@/types/demo";
import { delay, isValidEmail } from "@/lib/utils";

export const TWO_FACTOR_CODE = "482916";
const CHALLENGE_KEY = "cashmind_2fa_challenge";

export const DEMO_ACCOUNTS = [
  { role: "Finance Manager", email: "demo@cashmind.app", password: "Cashmind@Demo1" },
  { role: "Owner", email: "admin@cashmind.app", password: "Cashmind@Admin1" },
  { role: "Admin", email: "admin.ops@cashmind.app", password: "Cashmind@Ops1" },
  { role: "Viewer", email: "viewer@cashmind.app", password: "Cashmind@View1" },
  { role: "Accountant", email: "accountant@cashmind.app", password: "Cashmind@Acct1" },
  { role: "Super Admin", email: "super@cashmind.app", password: "Cashmind@Super1" },
] as const;

const BUILTIN_ADMIN_OPS = {
  id: "usr_admin_ops_001",
  email: "admin.ops@cashmind.app",
  password: "Cashmind@Ops1",
  name: "Nina Oberoi",
  role: "Admin",
  organizationId: "org_nova_001",
} as const;

function workspaceSuspended(user: User, state: DemoState) {
  if (user.role === "Super Admin") return false;
  const org = state.organizations.find((item) => item.id === user.organizationId);
  return org?.status === "suspended";
}

function ensureBuiltinDemoUsers() {
  const state = getDemoSnapshot();
  if (state.users.some((user) => user.email.toLowerCase() === BUILTIN_ADMIN_OPS.email)) return;
  const org = state.organizations.find((item) => item.id === BUILTIN_ADMIN_OPS.organizationId);
  if (!org) return;
  updateDemo((draft) => {
    if (draft.users.some((user) => user.email.toLowerCase() === BUILTIN_ADMIN_OPS.email)) return;
    draft.users.push({
      id: BUILTIN_ADMIN_OPS.id,
      name: BUILTIN_ADMIN_OPS.name,
      email: BUILTIN_ADMIN_OPS.email,
      password: BUILTIN_ADMIN_OPS.password,
      role: BUILTIN_ADMIN_OPS.role,
      organizationId: org.id,
      organizationName: org.name,
      avatarInitials: initialsFrom(BUILTIN_ADMIN_OPS.name),
      title: BUILTIN_ADMIN_OPS.role,
      phone: "",
      emailVerified: true,
      twoFactorEnabled: false,
      needsOnboarding: false,
    });
    const hasMembership = draft.memberships.some(
      (item) => item.userId === BUILTIN_ADMIN_OPS.id && item.organizationId === org.id,
    );
    if (!hasMembership) {
      draft.memberships.push({
        id: uid("mem"),
        userId: BUILTIN_ADMIN_OPS.id,
        organizationId: org.id,
        role: BUILTIN_ADMIN_OPS.role,
      });
    }
  });
}

export function homeFor(role: string) {
  return role === "Super Admin" ? "/admin" : "/app";
}

export function buildSession(user: User, state: DemoState, organizationId?: string): SessionUser {
  const orgId = organizationId ?? user.organizationId;
  const membership = state.memberships.find(
    (item) => item.userId === user.id && item.organizationId === orgId,
  );
  const org = state.organizations.find((item) => item.id === orgId);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: membership?.role ?? user.role,
    organizationId: orgId,
    organizationName: org?.name ?? user.organizationName,
    avatarInitials: user.avatarInitials,
  };
}

export async function loginWithPassword(
  email: string,
  password: string,
  portal: "workspace" | "admin" = "workspace",
): Promise<AuthResult> {
  await delay(500 + Math.random() * 250);
  const trimmedEmail = email.trim().toLowerCase();
  const fieldErrors: AuthResult["fieldErrors"] = {};

  if (!trimmedEmail) fieldErrors.email = "Email is required.";
  else if (!isValidEmail(trimmedEmail)) fieldErrors.email = "Enter a valid email address.";
  if (!password) fieldErrors.password = "Password is required.";
  else if (password.length < 8) fieldErrors.password = "Password must be at least 8 characters.";

  if (Object.keys(fieldErrors).length) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }

  ensureBuiltinDemoUsers();
  const state = getDemoSnapshot();
  const match = state.users.find((user) => user.email.toLowerCase() === trimmedEmail);
  if (!match || match.password !== password) {
    return {
      ok: false,
      error: "Invalid email or password. Check your credentials and try again.",
      fieldErrors: { email: " ", password: " " },
    };
  }

  if (portal === "admin" && match.role !== "Super Admin") {
    return {
      ok: false,
      error: "This door is for the platform team. Company users sign in on the main login page.",
    };
  }

  if (portal === "workspace" && workspaceSuspended(match, state)) {
    return {
      ok: false,
      error: "This workspace is suspended. Contact your platform administrator.",
    };
  }

  if (match.twoFactorEnabled) {
    localStorage.setItem(CHALLENGE_KEY, match.id);
    return { ok: true, next: "/two-factor" };
  }

  const session = buildSession(match, state);
  setSession(session);
  const next = match.needsOnboarding
    ? "/onboarding"
    : match.emailVerified === false
      ? "/verify-email"
      : homeFor(session.role);
  return { ok: true, user: session, next };
}

export async function signupWithPassword(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthResult> {
  await delay(600 + Math.random() * 300);
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const { password, confirmPassword } = input;
  const fieldErrors: AuthResult["fieldErrors"] = {};

  if (!name) fieldErrors.name = "Full name is required.";
  else if (name.length < 2) fieldErrors.name = "Name looks too short.";
  if (!email) fieldErrors.email = "Email is required.";
  else if (!isValidEmail(email)) fieldErrors.email = "Enter a valid email address.";
  if (!password) fieldErrors.password = "Password is required.";
  else if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  else if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    fieldErrors.password = "Include at least one uppercase letter and one number.";
  }
  if (!confirmPassword) fieldErrors.confirmPassword = "Confirm your password.";
  else if (confirmPassword !== password) fieldErrors.confirmPassword = "Passwords do not match.";

  if (Object.keys(fieldErrors).length) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }

  if (!getDemoSnapshot().globalSettings.allowSignups) {
    return { ok: false, error: "New signups are paused in platform settings." };
  }

  if (getDemoSnapshot().users.some((user) => user.email.toLowerCase() === email)) {
    return {
      ok: false,
      error: "An account with this email already exists.",
      fieldErrors: { email: "This email is already registered." },
    };
  }

  const userId = uid("usr");
  const orgId = uid("org");
  const first = name.split(" ")[0] ?? "New";
  const organizationName = `${first}'s Workspace`;
  const user: User = {
    id: userId,
    name,
    email,
    password,
    role: "Owner",
    organizationId: orgId,
    organizationName,
    avatarInitials: initialsFrom(name),
    title: "Owner",
    phone: "",
    emailVerified: false,
    twoFactorEnabled: false,
    needsOnboarding: true,
  };

  updateDemo((draft) => {
    draft.users.push(user);
    draft.organizations.push({
      id: orgId,
      name: organizationName,
      legalName: "",
      industry: "",
      gstin: "",
      address: "",
      website: "",
      plan: draft.globalSettings.defaultPlan || "Starter",
      status: "trial",
      color: "#2e8b9a",
      logoInitials: initialsFrom(organizationName),
      createdAt: "2026-12-04",
    });
    draft.memberships.push({
      id: uid("mem"),
      userId,
      organizationId: orgId,
      role: "Owner",
    });
    draft.preferences.push({
      userId,
      emailInvoices: true,
      emailOverdue: true,
      emailDigest: true,
      productUpdates: false,
    });
  });

  const session = buildSession(user, getDemoSnapshot());
  setSession(session);
  return { ok: true, user: session, next: "/verify-email" };
}

export function logout() {
  clearSession();
}

export function requestPasswordReset(email: string) {
  const trimmed = email.trim().toLowerCase();
  if (!isValidEmail(trimmed)) return { ok: false as const, error: "Enter a valid email address." };
  const user = getDemoSnapshot().users.find((item) => item.email.toLowerCase() === trimmed);
  if (!user) {
    return {
      ok: true as const,
      token: null,
      message: "If that email has an account, a reset link would be sent. No match was found in this demo.",
    };
  }
  const token = uid("rst");
  updateDemo((draft) => {
    const row = draft.users.find((item) => item.id === user.id);
    if (row) row.resetToken = token;
  });
  return {
    ok: true as const,
    token,
    message: "Demo mode shows the reset link here instead of sending email.",
  };
}

export function resetPassword(token: string, password: string) {
  if (!token) return "This reset link is missing a token.";
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return "Use at least 8 characters, with one uppercase letter and one number.";
  }
  const user = getDemoSnapshot().users.find((item) => item.resetToken === token);
  if (!user) return "This reset link is invalid or already used.";
  updateDemo((draft) => {
    const row = draft.users.find((item) => item.id === user.id);
    if (!row) return;
    row.password = password;
    row.resetToken = null;
  });
  return null;
}

export function verifyCurrentEmail() {
  const session = getSession();
  if (!session) return false;
  updateDemo((draft) => {
    const user = draft.users.find((item) => item.id === session.id);
    if (user) user.emailVerified = true;
  });
  return true;
}

export function confirmTwoFactor(code: string): AuthResult {
  const userId = localStorage.getItem(CHALLENGE_KEY);
  const user = getDemoSnapshot().users.find((item) => item.id === userId);
  if (!user) {
    return { ok: false, error: "Start from the sign-in page again." };
  }
  if (code.trim() !== TWO_FACTOR_CODE) {
    return { ok: false, error: "That code does not match.", fieldErrors: { code: "Use the demo code shown on this page." } };
  }
  localStorage.removeItem(CHALLENGE_KEY);
  const state = getDemoSnapshot();
  if (workspaceSuspended(user, state)) {
    return {
      ok: false,
      error: "This workspace is suspended. Contact your platform administrator.",
    };
  }
  const session = buildSession(user, state);
  setSession(session);
  return { ok: true, user: session, next: homeFor(session.role) };
}

export function challengePending() {
  if (typeof window === "undefined") return false;
  return Boolean(localStorage.getItem(CHALLENGE_KEY));
}
