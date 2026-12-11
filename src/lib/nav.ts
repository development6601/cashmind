import type { Permission } from "@/types/demo";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  permission: Permission;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const workspaceNav: NavSection[] = [
  {
    title: "Overview",
    items: [
      { href: "/app", label: "Dashboard", icon: "dashboard", permission: "dashboard" },
      { href: "/app/health", label: "Financial health", icon: "health", permission: "dashboard" },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/app/accounts", label: "Bank accounts", icon: "accounts", permission: "finance.read" },
      { href: "/app/transactions", label: "Transactions", icon: "transactions", permission: "finance.read" },
      { href: "/app/cash-flow", label: "Cash flow", icon: "cash", permission: "finance.read" },
      { href: "/app/expenses", label: "Expenses", icon: "expenses", permission: "finance.read" },
      { href: "/app/budgets", label: "Budgets", icon: "budgets", permission: "finance.read" },
      { href: "/app/revenue", label: "Revenue", icon: "revenue", permission: "finance.read" },
    ],
  },
  {
    title: "Billing",
    items: [
      { href: "/app/clients", label: "Clients", icon: "clients", permission: "billing.read" },
      { href: "/app/invoices", label: "Invoices", icon: "invoices", permission: "billing.read" },
      { href: "/app/payment-links", label: "Payment links", icon: "links", permission: "billing.read" },
      { href: "/app/collections", label: "Collections", icon: "collections", permission: "billing.read" },
      { href: "/app/recurring", label: "Recurring", icon: "recurring", permission: "billing.read" },
      { href: "/app/payments", label: "Payments", icon: "payments", permission: "billing.read" },
      { href: "/app/overdue", label: "Overdue", icon: "overdue", permission: "billing.read" },
      { href: "/app/automation", label: "Email automation", icon: "mail", permission: "billing.read" },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { href: "/app/copilot", label: "Finance copilot", icon: "spark", permission: "ai" },
      { href: "/app/collection-assistant", label: "Collection assistant", icon: "bot", permission: "ai" },
      { href: "/app/analyzer", label: "Health analyzer", icon: "activity", permission: "ai" },
      { href: "/app/forecast", label: "Forecasting", icon: "forecast", permission: "ai" },
      { href: "/app/risk", label: "Risk & anomalies", icon: "risk", permission: "ai" },
      { href: "/app/report-generator", label: "Report generator", icon: "report", permission: "ai" },
    ],
  },
  {
    title: "Reports",
    items: [
      { href: "/app/reports", label: "Financial reports", icon: "report", permission: "reports" },
      { href: "/app/audit", label: "Audit log", icon: "audit", permission: "audit" },
    ],
  },
  {
    title: "Workspace",
    items: [
      { href: "/app/workspaces", label: "Workspaces", icon: "layers", permission: "self" },
      { href: "/app/team", label: "Team", icon: "team", permission: "team" },
      { href: "/app/roles", label: "Roles", icon: "shield", permission: "roles" },
      { href: "/app/announcements", label: "Announcements", icon: "megaphone", permission: "self" },
      { href: "/app/notifications", label: "Notifications", icon: "bell", permission: "self" },
      { href: "/app/notifications/preferences", label: "Notification settings", icon: "sliders", permission: "self" },
      { href: "/app/settings", label: "Company settings", icon: "building", permission: "org" },
      { href: "/app/integrations", label: "Integrations", icon: "layers", permission: "org" },
      { href: "/app/profile", label: "Profile", icon: "user", permission: "self" },
      { href: "/app/billing", label: "Subscription", icon: "card", permission: "subscription" },
    ],
  },
];

export const platformNav: NavSection[] = [
  {
    title: "Platform",
    items: [
      { href: "/admin", label: "Platform dashboard", icon: "dashboard", permission: "platform" },
      { href: "/admin/organizations", label: "Organizations", icon: "building", permission: "platform" },
      { href: "/admin/users", label: "Users", icon: "team", permission: "platform" },
      { href: "/admin/subscriptions", label: "Subscriptions", icon: "card", permission: "platform" },
      { href: "/admin/billing", label: "Billing & payments", icon: "payments", permission: "platform" },
      { href: "/admin/analytics", label: "Analytics", icon: "forecast", permission: "platform" },
      { href: "/admin/tickets", label: "Support tickets", icon: "mail", permission: "platform" },
      { href: "/admin/audit", label: "Platform audit", icon: "audit", permission: "platform" },
      { href: "/admin/settings", label: "Global settings", icon: "sliders", permission: "platform" },
      { href: "/admin/announcements", label: "Announcements", icon: "megaphone", permission: "platform" },
    ],
  },
];

export function flatNav(sections: NavSection[]) {
  return sections.flatMap((section) => section.items);
}

export function permissionForPath(pathname: string, sections: NavSection[]) {
  const matches = flatNav(sections).filter((item) => {
    if (item.href === "/app" || item.href === "/admin") return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  });
  if (!matches.length) return null;
  matches.sort((a, b) => b.href.length - a.href.length);
  const best = matches[0];
  if (/\/(new|edit)$/.test(pathname)) {
    if (best.permission === "finance.read") return "finance.write" as const;
    if (best.permission === "billing.read") return "billing.write" as const;
  }
  return best.permission;
}

export function activeHref(pathname: string, sections: NavSection[]) {
  const matches = flatNav(sections).filter((item) => {
    if (item.href === "/app" || item.href === "/admin") return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  });
  matches.sort((a, b) => b.href.length - a.href.length);
  return matches[0]?.href ?? "";
}

export type BreadcrumbCrumb = {
  label: string;
  href?: string;
};

/** Home › section › page › detail crumbs for workspace or platform routes. */
export function breadcrumbsForPath(
  pathname: string,
  currentLabel?: string,
  sections: NavSection[] = pathname.startsWith("/admin") ? platformNav : workspaceNav,
): BreadcrumbCrumb[] {
  const isAdmin = pathname.startsWith("/admin");
  const rootHref = isAdmin ? "/admin" : "/app";
  const rootLabel = isAdmin ? "Platform" : "Home";
  const href = activeHref(pathname, sections);

  if (!href) {
    return [{ label: rootLabel, href: rootHref }];
  }

  const section = sections.find((entry) => entry.items.some((item) => item.href === href));
  const item = section?.items.find((entry) => entry.href === href);
  if (!section || !item) {
    return [{ label: rootLabel, href: rootHref }];
  }

  // Root dashboard — H1 is enough; skip a lone repeating crumb.
  if (item.href === rootHref && (pathname === rootHref || pathname === `${rootHref}/`)) {
    return [];
  }

  const crumbs: BreadcrumbCrumb[] = [{ label: rootLabel, href: rootHref }];

  if (section.title !== "Overview" && section.title !== "Platform") {
    crumbs.push({ label: section.title });
  }

  // On the nav leaf itself, stop at parents — the page H1 owns the title.
  if (pathname === item.href || pathname === `${item.href}/`) {
    return crumbs;
  }

  if (!pathname.startsWith(`${item.href}/`)) return crumbs;

  // Nested routes keep the nav item as a linkable parent, then the detail step.
  crumbs.push({ label: item.label, href: item.href });

  const tail = pathname.slice(item.href.length + 1).replace(/\/$/, "");
  if (!tail) return crumbs;

  if (tail === "new") {
    crumbs.push({ label: currentLabel?.trim() || "New" });
    return crumbs;
  }

  if (tail.endsWith("/edit") || tail === "edit") {
    crumbs.push({ label: currentLabel?.trim() || "Edit" });
    return crumbs;
  }

  if (tail === "preferences") {
    crumbs.push({ label: currentLabel?.trim() || "Preferences" });
    return crumbs;
  }

  // Keep detail crumbs short — the page H1 owns the full title.
  crumbs.push({ label: "Details" });
  return crumbs;
}
