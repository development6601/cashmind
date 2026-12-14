import type { DemoState, Permission } from "@/types/demo";

export const ROLE_ORDER = ["Viewer", "Accountant", "Finance Manager", "Admin", "Owner"] as const;

export const ROLE_RANK: Record<string, number> = {
  Viewer: 1,
  Accountant: 2,
  "Finance Manager": 3,
  Admin: 4,
  Owner: 5,
};

const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  Viewer: ["dashboard", "finance.read", "billing.read", "reports", "support", "self"],
  Accountant: [
    "dashboard",
    "finance.read",
    "finance.write",
    "billing.read",
    "billing.write",
    "reports",
    "ai",
    "support",
    "self",
  ],
  "Finance Manager": [
    "dashboard",
    "finance.read",
    "finance.write",
    "expense.approve",
    "billing.read",
    "billing.write",
    "reports",
    "audit",
    "ai",
    "support",
    "self",
  ],
  Admin: [
    "dashboard",
    "finance.read",
    "finance.write",
    "expense.approve",
    "billing.read",
    "billing.write",
    "reports",
    "audit",
    "ai",
    "team",
    "roles",
    "org",
    "support",
    "self",
  ],
};

export const PERMISSION_ROWS: { id: Permission; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "finance.read", label: "View finance" },
  { id: "finance.write", label: "Edit finance" },
  { id: "expense.approve", label: "Approve expenses" },
  { id: "billing.read", label: "View billing" },
  { id: "billing.write", label: "Edit billing" },
  { id: "ai", label: "AI tools" },
  { id: "reports", label: "Reports" },
  { id: "audit", label: "Audit log" },
  { id: "team", label: "Team" },
  { id: "roles", label: "Roles" },
  { id: "org", label: "Company settings" },
  { id: "subscription", label: "Subscription" },
  { id: "support", label: "Support tickets" },
];

export function can(
  role: string,
  permission: Permission,
  state?: DemoState,
  organizationId?: string,
) {
  if (permission === "self") return role !== "Super Admin";
  if (role === "Super Admin") return permission === "platform";
  if (role === "Owner") return permission !== "platform";

  let allowed = (ROLE_PERMISSIONS[role] ?? []).includes(permission);
  if (state && organizationId) {
    const grant = state.roleGrants.find(
      (item) =>
        item.organizationId === organizationId &&
        item.role === role &&
        item.permission === permission,
    );
    if (grant) allowed = grant.enabled;
  }
  return allowed;
}

export function roleHint(role: string) {
  switch (role) {
    case "Viewer":
      return "You can review cash, invoices, and reports. Creating, approving, and settings stay off for this role.";
    case "Accountant":
      return "You can update the ledger and invoices. Approvals, the team, and company settings stay with a finance manager or owner.";
    case "Finance Manager":
      return "You can run finance, collections, and AI. The team and the plan stay with an admin or owner.";
    case "Admin":
      return "You can manage the team and company profile. The subscription plan stays with the owner.";
    case "Owner":
      return "You have full access to this workspace, including the plan and role grants.";
    default:
      return "";
  }
}
