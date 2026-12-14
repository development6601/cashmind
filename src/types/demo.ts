import type { User } from "@/types";

export type Permission =
  | "dashboard"
  | "finance.read"
  | "finance.write"
  | "expense.approve"
  | "billing.read"
  | "billing.write"
  | "ai"
  | "reports"
  | "audit"
  | "team"
  | "roles"
  | "org"
  | "subscription"
  | "support"
  | "self"
  | "platform";

export interface Organization {
  id: string;
  name: string;
  legalName: string;
  industry: string;
  gstin: string;
  address: string;
  website: string;
  plan: string;
  status: string;
  color: string;
  logoInitials: string;
  createdAt: string;
}

export interface Membership {
  id: string;
  userId: string;
  organizationId: string;
  role: string;
}

export interface Plan {
  id: string;
  name: string;
  price: number;
  seats: number;
  blurb: string;
}

export interface BankAccount {
  id: string;
  organizationId: string;
  name: string;
  institution: string;
  mask: string;
  kind: string;
  balance: number;
  currency?: string;
  country?: string;
  ifsc?: string;
  swift?: string;
  status?: "active" | "archived";
  lastSyncedAt?: string;
}

export interface Transaction {
  id: string;
  organizationId: string;
  accountId: string;
  date: string;
  description: string;
  type: "income" | "expense" | "transfer";
  amount: number;
  category: string;
  counterparty: string;
  reference?: string;
  notes?: string;
  status?: "posted" | "archived";
  sourceType?: "expense" | "payment" | "manual";
  sourceId?: string;
}

export interface Expense {
  id: string;
  organizationId: string;
  submittedBy: string;
  merchant: string;
  category: string;
  amount: number;
  date: string;
  status: string;
  note: string;
  receiptName: string;
  receiptDataUrl?: string;
  receiptMime?: string;
  archived?: boolean;
  paymentMethod?: "bank" | "cash" | "reimburse";
  accountId?: string;
  reference?: string;
  transactionId?: string;
}

export interface Budget {
  id: string;
  organizationId: string;
  name: string;
  category: string;
  limit: number;
  period: string;
  status?: "active" | "archived";
}

export interface Client {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  gstin: string;
  address?: string;
  paymentTerms?: string;
  status?: "active" | "archived";
}

export interface InvoiceLine {
  description: string;
  quantity: number;
  rate: number;
}

export interface Invoice {
  id: string;
  organizationId: string;
  clientId: string;
  number: string;
  status: string;
  issueDate: string;
  dueDate: string;
  taxRate: number;
  amountPaid: number;
  notes: string;
  remindersSent: number;
  lines: InvoiceLine[];
  discount?: number;
  poNumber?: string;
  voidReason?: string;
}

export interface Payment {
  id: string;
  organizationId: string;
  invoiceId: string;
  amount: number;
  date: string;
  method: string;
  status: string;
  accountId?: string;
  transactionId?: string;
}

export interface PaymentLink {
  id: string;
  organizationId: string;
  invoiceId: string;
  code: string;
  status: string;
  createdAt: string;
}

export interface RecurringPayment {
  id: string;
  organizationId: string;
  clientId: string;
  name: string;
  amount: number;
  interval: string;
  nextDate: string;
  active: boolean;
  status?: "active" | "archived";
}

export interface AutomationRule {
  id: string;
  organizationId: string;
  name: string;
  timing: string;
  enabled: boolean;
  templateId: string;
  status?: "active" | "archived";
}

export interface EmailTemplate {
  id: string;
  organizationId: string;
  name: string;
  subject: string;
  body: string;
}

export interface Notification {
  id: string;
  userId: string;
  organizationId: string;
  title: string;
  body: string;
  tone: string;
  read: boolean;
  href: string;
  createdAt: string;
}

export interface Preference {
  userId: string;
  emailInvoices: boolean;
  emailOverdue: boolean;
  emailDigest: boolean;
  productUpdates: boolean;
}

export interface AuditLog {
  id: string;
  scope: "organization" | "platform";
  organizationId: string;
  actor: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface Anomaly {
  id: string;
  organizationId: string;
  title: string;
  detail: string;
  severity: string;
  status: string;
  amount: number;
  detectedAt: string;
}

export interface ForecastPoint {
  id: string;
  organizationId: string;
  month: string;
  cashIn: number;
  cashOut: number;
}

export interface ReportRow {
  label: string;
  amount: number;
}

export interface Report {
  id: string;
  organizationId: string;
  name: string;
  type: string;
  summary: string;
  createdAt: string;
  rows: ReportRow[];
}

export interface Invite {
  id: string;
  organizationId: string;
  email: string;
  role: string;
  code: string;
  status: string;
}

export interface RoleGrant {
  organizationId: string;
  role: string;
  permission: Permission;
  enabled: boolean;
}

export interface CopilotMessage {
  id: string;
  organizationId: string;
  userId: string;
  role: "user" | "assistant";
  text: string;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  author: string;
  body: string;
  at: string;
  staff: boolean;
}

export interface Ticket {
  id: string;
  organizationId: string;
  subject: string;
  status: string;
  priority: string;
  requester: string;
  createdAt: string;
  messages: TicketMessage[];
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: string;
  createdAt: string;
}

export interface PlatformPayment {
  id: string;
  organizationId: string;
  amount: number;
  date: string;
  status: string;
  description: string;
}

export interface GlobalSettings {
  platformName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  allowSignups: boolean;
  defaultPlan: string;
}

export interface DemoState {
  schemaVersion: number;
  note: string;
  users: User[];
  memberships: Membership[];
  organizations: Organization[];
  plans: Plan[];
  accounts: BankAccount[];
  transactions: Transaction[];
  expenses: Expense[];
  budgets: Budget[];
  clients: Client[];
  invoices: Invoice[];
  payments: Payment[];
  paymentLinks: PaymentLink[];
  recurring: RecurringPayment[];
  automationRules: AutomationRule[];
  emailTemplates: EmailTemplate[];
  notifications: Notification[];
  preferences: Preference[];
  auditLogs: AuditLog[];
  anomalies: Anomaly[];
  forecasts: ForecastPoint[];
  reports: Report[];
  invites: Invite[];
  roleGrants: RoleGrant[];
  copilotMessages: CopilotMessage[];
  tickets: Ticket[];
  announcements: Announcement[];
  platformPayments: PlatformPayment[];
  globalSettings: GlobalSettings;
}
