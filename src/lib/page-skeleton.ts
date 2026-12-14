export type PageSkeletonVariant =
  | "dashboard"
  | "health"
  | "table"
  | "bars"
  | "cards"
  | "stats-table"
  | "form"
  | "chat"
  | "detail"
  | "inbox";

export type PageSkeletonConfig = {
  title: string;
  variant: PageSkeletonVariant;
};

/**
 * Map app routes to skeleton layouts that mirror the real page structure,
 * so loading states don't jump when content arrives.
 */
export function resolvePageSkeleton(pathname: string | null | undefined): PageSkeletonConfig {
  const path = (pathname ?? "").replace(/\/$/, "") || "/";

  const rules: Array<{ test: RegExp; config: PageSkeletonConfig }> = [
    // Workspace — overview
    { test: /^\/app$/, config: { title: "Dashboard", variant: "dashboard" } },
    { test: /^\/app\/health$/, config: { title: "Financial health", variant: "health" } },

    // Finance
    { test: /^\/app\/accounts\/[^/]+$/, config: { title: "Account", variant: "detail" } },
    { test: /^\/app\/accounts$/, config: { title: "Bank accounts", variant: "table" } },
    { test: /^\/app\/transactions\/[^/]+$/, config: { title: "Transaction", variant: "detail" } },
    { test: /^\/app\/transactions$/, config: { title: "Transactions", variant: "table" } },
    { test: /^\/app\/cash-flow$/, config: { title: "Cash flow", variant: "bars" } },
    { test: /^\/app\/expenses\/[^/]+$/, config: { title: "Expense", variant: "form" } },
    { test: /^\/app\/expenses$/, config: { title: "Expenses", variant: "table" } },
    { test: /^\/app\/budgets\/[^/]+$/, config: { title: "Budget", variant: "cards" } },
    { test: /^\/app\/budgets$/, config: { title: "Budgets", variant: "cards" } },
    { test: /^\/app\/revenue$/, config: { title: "Revenue", variant: "bars" } },

    // Billing
    { test: /^\/app\/clients\/[^/]+$/, config: { title: "Client", variant: "detail" } },
    { test: /^\/app\/clients$/, config: { title: "Clients", variant: "table" } },
    { test: /^\/app\/invoices\/new$/, config: { title: "New invoice", variant: "form" } },
    { test: /^\/app\/invoices\/[^/]+\/edit$/, config: { title: "Edit invoice", variant: "form" } },
    { test: /^\/app\/invoices\/[^/]+$/, config: { title: "Invoice", variant: "detail" } },
    { test: /^\/app\/invoices$/, config: { title: "Invoices", variant: "table" } },
    { test: /^\/app\/payment-links$/, config: { title: "Payment links", variant: "table" } },
    { test: /^\/app\/collections$/, config: { title: "Collections", variant: "stats-table" } },
    { test: /^\/app\/recurring$/, config: { title: "Recurring payments", variant: "table" } },
    { test: /^\/app\/payments$/, config: { title: "Payment history", variant: "table" } },
    { test: /^\/app\/overdue$/, config: { title: "Overdue invoices", variant: "table" } },
    { test: /^\/app\/automation$/, config: { title: "Email automation", variant: "form" } },

    // Intelligence
    { test: /^\/app\/copilot$/, config: { title: "Finance copilot", variant: "chat" } },
    { test: /^\/app\/collection-assistant$/, config: { title: "Collection assistant", variant: "table" } },
    { test: /^\/app\/analyzer$/, config: { title: "Health analyzer", variant: "health" } },
    { test: /^\/app\/forecast$/, config: { title: "Forecast", variant: "bars" } },
    { test: /^\/app\/risk$/, config: { title: "Risk and anomalies", variant: "cards" } },
    { test: /^\/app\/report-generator$/, config: { title: "Report generator", variant: "form" } },

    // Reporting
    { test: /^\/app\/reports\/[^/]+$/, config: { title: "Report", variant: "detail" } },
    { test: /^\/app\/reports$/, config: { title: "Financial reports", variant: "table" } },
    { test: /^\/app\/audit$/, config: { title: "Audit log", variant: "table" } },

    // Settings
    { test: /^\/app\/team$/, config: { title: "Team", variant: "table" } },
    { test: /^\/app\/roles$/, config: { title: "Roles and permissions", variant: "form" } },
    { test: /^\/app\/announcements$/, config: { title: "Announcements", variant: "cards" } },
    { test: /^\/app\/support$/, config: { title: "Support tickets", variant: "inbox" } },
    { test: /^\/app\/notifications\/preferences$/, config: { title: "Notification settings", variant: "form" } },
    { test: /^\/app\/notifications$/, config: { title: "Notifications", variant: "table" } },
    { test: /^\/app\/settings$/, config: { title: "Company settings", variant: "form" } },
    { test: /^\/app\/profile$/, config: { title: "Profile", variant: "form" } },
    { test: /^\/app\/billing$/, config: { title: "Subscription", variant: "form" } },
    { test: /^\/app\/workspaces$/, config: { title: "Workspaces", variant: "form" } },
    { test: /^\/app\/integrations$/, config: { title: "Integrations", variant: "cards" } },

    // Platform admin
    { test: /^\/admin$/, config: { title: "Platform overview", variant: "dashboard" } },
    { test: /^\/admin\/organizations\/[^/]+$/, config: { title: "Organization", variant: "detail" } },
    { test: /^\/admin\/organizations$/, config: { title: "Organizations", variant: "table" } },
    { test: /^\/admin\/users$/, config: { title: "Users", variant: "table" } },
    { test: /^\/admin\/subscriptions$/, config: { title: "Subscriptions", variant: "table" } },
    { test: /^\/admin\/billing$/, config: { title: "Billing and payments", variant: "table" } },
    { test: /^\/admin\/analytics$/, config: { title: "Analytics", variant: "bars" } },
    { test: /^\/admin\/tickets$/, config: { title: "Support tickets", variant: "inbox" } },
    { test: /^\/admin\/audit$/, config: { title: "Platform audit", variant: "table" } },
    { test: /^\/admin\/settings$/, config: { title: "Global settings", variant: "form" } },
    { test: /^\/admin\/announcements$/, config: { title: "Announcements", variant: "cards" } },
  ];

  for (const rule of rules) {
    if (rule.test.test(path)) return rule.config;
  }

  if (path.startsWith("/admin")) {
    return { title: "Platform", variant: "table" };
  }
  if (path.startsWith("/app")) {
    return { title: "Workspace", variant: "table" };
  }
  return { title: "Loading", variant: "table" };
}
