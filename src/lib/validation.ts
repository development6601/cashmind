import { getDemoToday } from "@/lib/demo-calendar";
import { isValidEmail } from "@/lib/utils";

export type FieldErrors = Record<string, string>;

export function hasErrors(errors: FieldErrors) {
  return Object.keys(errors).length > 0;
}

export function requiredText(value: string, label: string, min = 1): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < min) return `${label} looks too short.`;
  return undefined;
}

export function validateEmail(value: string, { required = true }: { required?: boolean } = {}): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return required ? "Email is required." : undefined;
  if (!isValidEmail(trimmed)) return "Enter a valid email address.";
  return undefined;
}

export function validatePassword(
  value: string,
  {
    required = true,
    strong = false,
  }: { required?: boolean; strong?: boolean } = {},
): string | undefined {
  if (!value) return required ? "Password is required." : undefined;
  if (value.length < 8) return "Use at least 8 characters.";
  if (strong && (!/[A-Z]/.test(value) || !/[0-9]/.test(value))) {
    return "Include at least one uppercase letter and one number.";
  }
  return undefined;
}

export function validatePhone(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 10) return "Enter a valid phone number.";
  return undefined;
}

export function validateGstin(value: string): string | undefined {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) return undefined;
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(trimmed)) {
    return "Enter a valid 15-character GSTIN.";
  }
  return undefined;
}

export function validateWebsite(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    const url = trimmed.includes("://") ? trimmed : `https://${trimmed}`;
    const parsed = new URL(url);
    if (!parsed.hostname.includes(".")) return "Enter a valid website.";
    return undefined;
  } catch {
    return "Enter a valid website.";
  }
}

export function validatePositiveAmount(value: number | string, label = "Amount"): string | undefined {
  const amount = typeof value === "number" ? value : Number(String(value).replace(/\D/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) return `${label} must be greater than zero.`;
  return undefined;
}

export function validateClientForm(values: {
  name: string;
  email: string;
  phone: string;
  city: string;
  gstin: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const name = requiredText(values.name, "Name", 2);
  if (name) errors.name = name;
  const email = validateEmail(values.email, { required: false });
  if (email) errors.email = email;
  const phone = validatePhone(values.phone);
  if (phone) errors.phone = phone;
  const gstin = validateGstin(values.gstin);
  if (gstin) errors.gstin = gstin;
  return errors;
}

export function validateBudgetForm(values: { name: string; category: string; limit: number }): FieldErrors {
  const errors: FieldErrors = {};
  const name = requiredText(values.name, "Name", 2);
  if (name) errors.name = name;
  if (!values.category.trim()) errors.category = "Category is required.";
  const limit = validatePositiveAmount(values.limit, "Monthly limit");
  if (limit) errors.limit = limit;
  return errors;
}

export function validateInviteForm(values: { email: string }): FieldErrors {
  const errors: FieldErrors = {};
  const email = validateEmail(values.email);
  if (email) errors.email = email;
  return errors;
}

export function validateOrganizationForm(values: {
  name: string;
  legalName: string;
  industry: string;
  gstin: string;
  address: string;
  website: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const name = requiredText(values.name, "Display name", 2);
  if (name) errors.name = name;
  const gstin = validateGstin(values.gstin);
  if (gstin) errors.gstin = gstin;
  const website = validateWebsite(values.website);
  if (website) errors.website = website;
  return errors;
}

export function validateProfileForm(values: { name: string; title: string; phone: string }): FieldErrors {
  const errors: FieldErrors = {};
  const name = requiredText(values.name, "Name", 2);
  if (name) errors.name = name;
  const phone = validatePhone(values.phone);
  if (phone) errors.phone = phone;
  return errors;
}

export function validatePasswordChange(values: {
  currentPassword: string;
  nextPassword: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.currentPassword.trim()) {
    errors.currentPassword = "Current password is required.";
  }
  const next = validatePassword(values.nextPassword, { strong: true });
  if (next) errors.nextPassword = next;
  else if (
    values.currentPassword &&
    values.nextPassword &&
    values.currentPassword === values.nextPassword
  ) {
    errors.nextPassword = "New password must be different from your current password.";
  }
  return errors;
}

export function validateOnboardingForm(values: { company: string; industry: string }): FieldErrors {
  const errors: FieldErrors = {};
  const company = requiredText(values.company, "Company name", 2);
  if (company) errors.company = company;
  const industry = requiredText(values.industry, "Industry");
  if (industry) errors.industry = industry;
  return errors;
}

export function validateTenantForm(values: {
  name: string;
  ownerName: string;
  ownerEmail: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const name = requiredText(values.name, "Company name", 2);
  if (name) errors.name = name;
  const ownerName = requiredText(values.ownerName, "Owner name", 2);
  if (ownerName) errors.ownerName = ownerName;
  const ownerEmail = validateEmail(values.ownerEmail);
  if (ownerEmail) errors.ownerEmail = ownerEmail;
  return errors;
}

export function validateAnnouncementForm(values: { title: string; body: string }): FieldErrors {
  const errors: FieldErrors = {};
  const title = requiredText(values.title, "Title", 2);
  if (title) errors.title = title;
  const body = requiredText(values.body, "Message", 2);
  if (body) errors.body = body;
  return errors;
}

export function validateGlobalSettingsForm(values: {
  platformName: string;
  supportEmail: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const name = requiredText(values.platformName, "Platform name", 2);
  if (name) errors.platformName = name;
  const email = validateEmail(values.supportEmail);
  if (email) errors.supportEmail = email;
  return errors;
}

export function validateNotFutureDate(value: string, label = "Date"): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed > getDemoToday()) return `${label} cannot be in the future.`;
  return undefined;
}

export function validateInvoiceForm(values: {
  clientId: string;
  dueDate: string;
  lines: Array<{ description: string; quantity: number; rate: number }>;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.clientId) errors.clientId = "Select a client.";
  const dueDateError = validateNotFutureDate(values.dueDate, "Due date");
  if (dueDateError) errors.dueDate = dueDateError;
  const validLines = values.lines.filter(
    (line) => line.description.trim() && line.quantity > 0 && line.rate > 0,
  );
  if (!validLines.length) {
    errors.lines = "Add at least one line with description, quantity, and rate.";
  }
  return errors;
}

export function validateForgotPassword(email: string): FieldErrors {
  const errors: FieldErrors = {};
  const message = validateEmail(email);
  if (message) errors.email = message;
  return errors;
}

export function validateResetPassword(password: string): FieldErrors {
  const errors: FieldErrors = {};
  const message = validatePassword(password, { strong: true });
  if (message) errors.password = message;
  return errors;
}

export function validateTwoFactorCode(code: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmed = code.trim();
  if (!trimmed) errors.code = "Enter the 6-digit code.";
  else if (!/^\d{6}$/.test(trimmed)) errors.code = "Code must be 6 digits.";
  return errors;
}

export function validateInviteAccept(values: { name: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  const name = requiredText(values.name, "Name", 2);
  if (name) errors.name = name;
  const password = validatePassword(values.password, { strong: true });
  if (password) errors.password = password;
  return errors;
}

export function validateRequiredMessage(value: string, label = "Message"): FieldErrors {
  const errors: FieldErrors = {};
  const message = requiredText(value, label, 1);
  if (message) errors.body = message;
  return errors;
}

export function validateReportPrompt(prompt: string): FieldErrors {
  const errors: FieldErrors = {};
  const message = requiredText(prompt, "Prompt", 2);
  if (message) errors.prompt = message;
  return errors;
}

export function validateCopilotQuestion(value: string): FieldErrors {
  const errors: FieldErrors = {};
  const message = requiredText(value, "Question", 2);
  if (message) errors.text = message;
  return errors;
}
