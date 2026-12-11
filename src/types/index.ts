export type UserRole =
  | "Super Admin"
  | "Owner"
  | "Admin"
  | "Finance Manager"
  | "Accountant"
  | "Viewer";

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole | string;
  organizationId: string;
  organizationName: string;
  avatarInitials: string;
  title?: string;
  phone?: string;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
  needsOnboarding?: boolean;
  resetToken?: string | null;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  organizationId: string;
  organizationName: string;
  avatarInitials: string;
}

export interface AuthResult {
  ok: boolean;
  user?: SessionUser;
  error?: string;
  next?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password" | "confirmPassword" | "code", string>>;
}

export interface LandingFeature {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface LandingWorkflowStep {
  step: string;
  title: string;
  description: string;
}
