import {
  budgetPeriodMonths,
  clampToDemoToday,
  getDemoMonth,
  getDemoToday,
  getPriorMonth,
  initialFormDate,
  monthLongLabel,
  monthShortLabel,
  recentMonthKeys,
  trailingMonthKeys,
  yearMonthKeys,
} from "@/lib/demo-calendar";
import type {
  Budget,
  Client,
  DemoState,
  Invoice,
  InvoiceLine,
} from "@/types/demo";
import type { User } from "@/types";

export {
  clampToDemoToday,
  getDemoToday,
  getDemoMonth,
  getPriorMonth,
  initialFormDate,
  monthLongLabel,
  monthShortLabel,
  trailingMonthKeys,
  yearMonthKeys,
};

export interface InvoiceTotals {
  subtotal: number;
  tax: number;
  total: number;
  balance: number;
}

export interface Metrics {
  cash: number;
  inflow: number;
  outflow: number;
  net: number;
  outstanding: number;
  overdueAmount: number;
  overdueCount: number;
  burn: number;
  runwayMonths: number | null;
  mrr: number;
  arr: number;
  healthScore: number;
  healthLabel: string;
  warnings: string[];
}

export interface WorkspaceData {
  orgId: string;
  accounts: DemoState["accounts"];
  transactions: DemoState["transactions"];
  expenses: DemoState["expenses"];
  budgets: DemoState["budgets"];
  clients: Client[];
  invoices: Invoice[];
  payments: DemoState["payments"];
  paymentLinks: DemoState["paymentLinks"];
  recurring: DemoState["recurring"];
  automationRules: DemoState["automationRules"];
  emailTemplates: DemoState["emailTemplates"];
  notifications: DemoState["notifications"];
  auditLogs: DemoState["auditLogs"];
  anomalies: DemoState["anomalies"];
  forecasts: DemoState["forecasts"];
  reports: DemoState["reports"];
  invites: DemoState["invites"];
  members: { user: User; role: string }[];
  metrics: Metrics;
}

export function invoiceTotals(
  invoice: Pick<Invoice, "lines" | "taxRate" | "amountPaid"> & { discount?: number },
): InvoiceTotals {
  const subtotal = invoice.lines.reduce((sum, line) => sum + line.quantity * line.rate, 0);
  const discount = Math.min(Math.max(0, invoice.discount ?? 0), subtotal);
  const taxable = Math.max(0, subtotal - discount);
  const rate = invoice.taxRate > 1 ? invoice.taxRate / 100 : invoice.taxRate;
  const tax = Math.round(taxable * rate);
  const total = taxable + tax;
  const balance = Math.max(0, total - invoice.amountPaid);
  return { subtotal, tax, total, balance };
}

export function lineAmount(line: InvoiceLine) {
  return line.quantity * line.rate;
}

export function daysPastDue(dueDate: string) {
  const today = new Date(`${getDemoToday()}T00:00:00`);
  const due = new Date(`${dueDate}T00:00:00`);
  return Math.floor((today.getTime() - due.getTime()) / 86_400_000);
}

export function clientName(clients: Client[], clientId: string) {
  return clients.find((client) => client.id === clientId)?.name ?? "Client";
}

export function clientBalance(invoices: Invoice[], clientId: string) {
  return invoices
    .filter(
      (invoice) =>
        invoice.clientId === clientId &&
        invoice.status !== "draft" &&
        invoice.status !== "paid" &&
        invoice.status !== "void",
    )
    .reduce((sum, invoice) => sum + invoiceTotals(invoice).balance, 0);
}

export function budgetSpent(
  transactions: DemoState["transactions"],
  category: string,
  periodOrMonth: string = getDemoMonth(),
) {
  const months = periodOrMonth.includes("-") && periodOrMonth.length === 7
    ? [periodOrMonth]
    : budgetPeriodMonths(periodOrMonth);
  return transactions
    .filter(
      (transaction) =>
        transaction.type === "expense" &&
        transaction.category === category &&
        months.some((month) => transaction.date.startsWith(month)),
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}

function flowForMonths(transactions: DemoState["transactions"], months: string[]) {
  return months.map((month) => {
    const rows = transactions.filter((transaction) => transaction.date.startsWith(month));
    const income = rows
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const expense = rows
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    return { month, label: monthShortLabel(month), income, expense };
  });
}

export function monthlyFlow(transactions: DemoState["transactions"], count = 3) {
  return flowForMonths(transactions, recentMonthKeys(count));
}

/** Trailing cash-flow window ending at `endMonth` (defaults to current demo month). */
export function trailingFlow(
  transactions: DemoState["transactions"],
  endMonth = getDemoMonth(),
  count = 11,
) {
  return flowForMonths(transactions, trailingMonthKeys(endMonth, count));
}

/** Full calendar-year cash flow (defaults to the live demo year). */
export function yearlyFlow(transactions: DemoState["transactions"], year?: number) {
  return flowForMonths(transactions, yearMonthKeys(year));
}

function healthLabel(score: number) {
  if (score >= 80) return "Strong";
  if (score >= 65) return "Watch";
  return "At risk";
}

export function buildMetrics(
  state: Pick<DemoState, "accounts" | "transactions" | "invoices" | "recurring" | "budgets">,
  orgId: string,
): Metrics {
  const accounts = state.accounts.filter((account) => account.organizationId === orgId);
  const transactions = state.transactions.filter((transaction) => transaction.organizationId === orgId);
  const invoices = state.invoices.filter((invoice) => invoice.organizationId === orgId);
  const recurring = state.recurring.filter((item) => item.organizationId === orgId && item.active);
  const budgets = state.budgets.filter((budget) => budget.organizationId === orgId);

  const cash = accounts.reduce((sum, account) => sum + account.balance, 0);
  const currentMonth = getDemoMonth();
  const previousMonth = getPriorMonth();
  const monthRows = transactions.filter((transaction) => transaction.date.startsWith(currentMonth));
  const inflow = monthRows
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const outflow = monthRows
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const burn = transactions
    .filter(
      (transaction) => transaction.type === "expense" && transaction.date.startsWith(previousMonth),
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const openInvoices = invoices.filter((invoice) => !["draft", "paid"].includes(invoice.status));
  const outstanding = openInvoices.reduce((sum, invoice) => sum + invoiceTotals(invoice).balance, 0);
  const overdue = invoices.filter((invoice) => invoice.status === "overdue");
  const overdueAmount = overdue.reduce((sum, invoice) => sum + invoiceTotals(invoice).balance, 0);
  const mrr = recurring
    .filter((item) => item.interval === "Monthly")
    .reduce((sum, item) => sum + item.amount, 0);
  const runwayMonths = burn > 0 ? cash / burn : null;

  const warnings: string[] = [];
  if (overdue.length) {
    warnings.push(
      `${overdue.length} invoice${overdue.length === 1 ? "" : "s"} overdue. Open balance is still sitting with those clients.`,
    );
  }
  if (runwayMonths !== null && runwayMonths < 6) {
    warnings.push("Cash runway is under six months at last month's spend.");
  }
  if (outflow > inflow) {
    warnings.push("Money out is ahead of money in this month.");
  }
  budgets.forEach((budget) => {
    const spent = budgetSpent(transactions, budget.category, budget.period);
    if (budget.limit > 0 && spent / budget.limit >= 0.85) {
      warnings.push(
        `${budget.name} is ${Math.round((spent / budget.limit) * 100)}% of the ${monthLongLabel(currentMonth)} budget.`,
      );
    }
  });

  let healthScore = 90;
  healthScore -= Math.min(24, overdue.length * 6);
  if (runwayMonths !== null && runwayMonths < 3) healthScore -= 18;
  else if (runwayMonths !== null && runwayMonths < 6) healthScore -= 8;
  if (inflow > 0 && outflow > inflow * 1.5) healthScore -= 6;
  healthScore -= budgets.filter((budget) => budgetSpent(transactions, budget.category, budget.period) > budget.limit).length * 8;
  healthScore = Math.max(32, Math.min(96, healthScore));

  return {
    cash,
    inflow,
    outflow,
    net: inflow - outflow,
    outstanding,
    overdueAmount,
    overdueCount: overdue.length,
    burn,
    runwayMonths,
    mrr,
    arr: mrr * 12,
    healthScore,
    healthLabel: healthLabel(healthScore),
    warnings,
  };
}

export function selectWorkspace(state: DemoState, orgId: string, userId: string): WorkspaceData {
  const transactions = state.transactions
    .filter((transaction) => transaction.organizationId === orgId && transaction.status !== "archived")
    .sort((a, b) => b.date.localeCompare(a.date));

  const members = state.memberships
    .filter((membership) => membership.organizationId === orgId)
    .map((membership) => {
      const user = state.users.find((item) => item.id === membership.userId);
      return user ? { user, role: membership.role } : null;
    })
    .filter((item): item is { user: User; role: string } => Boolean(item));

  return {
    orgId,
    accounts: state.accounts.filter((account) => account.organizationId === orgId && account.status !== "archived"),
    transactions,
    expenses: state.expenses.filter((expense) => expense.organizationId === orgId && !expense.archived),
    budgets: state.budgets.filter((budget) => budget.organizationId === orgId && budget.status !== "archived"),
    clients: state.clients.filter((client) => client.organizationId === orgId && client.status !== "archived"),
    invoices: state.invoices.filter((invoice) => invoice.organizationId === orgId),
    payments: state.payments.filter((payment) => payment.organizationId === orgId),
    paymentLinks: state.paymentLinks.filter((link) => link.organizationId === orgId),
    recurring: state.recurring.filter((item) => item.organizationId === orgId && item.status !== "archived"),
    automationRules: state.automationRules.filter((rule) => rule.organizationId === orgId && rule.status !== "archived"),
    emailTemplates: state.emailTemplates.filter((template) => template.organizationId === orgId),
    notifications: state.notifications.filter(
      (notification) => notification.organizationId === orgId && notification.userId === userId,
    ),
    auditLogs: state.auditLogs.filter(
      (log) => log.scope === "organization" && log.organizationId === orgId,
    ),
    anomalies: state.anomalies.filter((item) => item.organizationId === orgId),
    forecasts: state.forecasts.filter((item) => item.organizationId === orgId),
    reports: state.reports.filter((report) => report.organizationId === orgId),
    invites: state.invites.filter((invite) => invite.organizationId === orgId),
    members,
    metrics: buildMetrics(state, orgId),
  };
}

export function planByName(state: DemoState, name: string) {
  return state.plans.find((plan) => plan.name === name);
}

export function spentOf(budget: Budget, transactions: DemoState["transactions"]) {
  return budgetSpent(transactions, budget.category);
}
