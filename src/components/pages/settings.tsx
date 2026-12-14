"use client";

import { Card, Field, FieldLabel, ListToolbar, Page, PageLoadingSkeleton, Pagination, StatusBadge, inputClass } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import { Bell, Check, Eye, EyeOff, FileText, Lock, Mail, Megaphone, Shield, UserRound } from "lucide-react";
import { toastSuccess } from "@/lib/toast-store";
import type { LucideIcon } from "lucide-react";
import {
  changePassword,
  completeOnboarding,
  inviteMember,
  markAllNotificationsRead,
  markNotificationRead,
  removeMember,
  revokeInvite,
  savePreferences,
  setPlan,
  setRoleGrant,
  setTwoFactor,
  switchWorkspace,
  updateMemberRole,
  updateOrganization,
  updateProfile,
} from "@/lib/actions";
import { planByName } from "@/lib/finance";
import { formatWhen, inr } from "@/lib/format";
import { PERMISSION_ROWS, ROLE_ORDER, ROLE_RANK, can } from "@/lib/permissions";
import { filterOptionsFromValues, useListQuery } from "@/lib/use-list-query";
import { usePageReady } from "@/lib/use-page-ready";
import { useWorkspace } from "@/lib/use-workspace";
import {
  type FieldErrors,
  validateInviteForm,
  validateOnboardingForm,
  validateOrganizationForm,
  validatePasswordChange,
  validateProfileForm,
} from "@/lib/validation";
import type { Permission } from "@/types/demo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function TeamPage() {
  const ws = useWorkspace();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Accountant");
  const [code, setCode] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const ready = usePageReady(2000, ws.orgId);
  const membersList = useListQuery({
    rows: ws.members,
    searchKeys: [(member) => member.user.name, (member) => member.user.email, (member) => member.role],
  });
  const invitesList = useListQuery({
    rows: ws.invites,
    searchKeys: ["email", "role"],
    initialFilters: { status: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Team" variant="table" />;
  if (!ws.org || !ws.session) return null;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <Page eyebrow="Workspace" title="Team" description="Invite teammates, assign roles, and manage who can access this workspace.">
      <Card>
        <form
          className="grid gap-3 md:grid-cols-[1fr_180px_auto] md:items-end"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const nextErrors = validateInviteForm({ email });
            setErrors(nextErrors);
            if (Object.keys(nextErrors).length) return;
            const next = inviteMember(email, role);
            if (next) {
              setCode(next);
              setEmail("");
              setErrors({});
            }
          }}
        >
          <Field label="Email" error={errors.email}>
            <input
              className={inputClass(errors.email)}
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) setErrors({});
              }}
              aria-invalid={Boolean(errors.email)}
            />
          </Field>
          <Field label="Role">
            <Select
              value={role}
              onChange={setRole}
              options={ROLE_ORDER.filter((item) => item !== "Owner")}
            />
          </Field>
          <Button type="submit">Create invite</Button>
        </form>
        {code ? <p className="mt-3 text-sm text-navy">Invite link: {origin}/invite/{code}</p> : null}
      </Card>
      <Card className="space-y-3">
        <h2 className="font-display text-lg font-bold text-navy">People</h2>
        <ListToolbar
          query={membersList.query}
          onQueryChange={membersList.setQuery}
          placeholder="Search name, email, or role"
          resultCount={membersList.total}
        />
        <ul className="divide-y divide-line">
          {membersList.visible.map((member) => (
            <li key={member.user.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-navy">{member.user.name}</p>
                <p className="text-muted">{member.user.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {member.role === "Owner" || member.user.id === ws.session?.id || !ws.allow("team") ? (
                  <StatusBadge value={member.role} />
                ) : (
                  <>
                    <Select
                      size="sm"
                      className="min-w-[150px]"
                      value={member.role}
                      onChange={(value) => updateMemberRole(member.user.id, value)}
                      options={ROLE_ORDER.filter((item) => item !== "Owner")}
                    />
                    <Button variant="outline" className="h-9 px-3 text-xs" onClick={() => removeMember(member.user.id)}>
                      Remove
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
          {!membersList.total ? <li className="py-2 text-slate-500">No members match.</li> : null}
        </ul>
        {membersList.total ? (
          <Pagination
            page={membersList.page}
            pageCount={membersList.pageCount}
            total={membersList.total}
            pageSize={membersList.pageSize}
            onPageChange={membersList.setPage}
            onPageSizeChange={membersList.setPageSize}
          />
        ) : null}
      </Card>
      <Card className="space-y-3">
        <h2 className="font-display text-lg font-bold text-navy">Invites</h2>
        <ListToolbar
          query={invitesList.query}
          onQueryChange={invitesList.setQuery}
          placeholder="Search email or role"
          resultCount={invitesList.total}
          filters={[
            {
              id: "status",
              label: "Status",
              options: filterOptionsFromValues(ws.invites.map((invite) => invite.status)),
            },
          ]}
          filterValues={invitesList.filterValues}
          onFilterChange={invitesList.setFilter}
        />
        <ul className="space-y-2 text-sm">
          {invitesList.visible.map((invite) => (
            <li key={invite.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex flex-wrap items-center gap-2">
                {invite.email} · {invite.role} · <StatusBadge value={invite.status} />
              </span>
              <span className="inline-flex items-center gap-3">
                {invite.status === "pending" ? (
                  <>
                    <Link className="font-semibold text-teal" href={`/invite/${invite.code}`}>
                      Invite link
                    </Link>
                    {ws.allow("team") ? (
                      <button type="button" className="text-sm font-semibold text-rose-700" onClick={() => revokeInvite(invite.id)}>
                        Revoke
                      </button>
                    ) : null}
                  </>
                ) : null}
              </span>
            </li>
          ))}
          {!invitesList.total ? <li className="text-slate-500">No invites match.</li> : null}
        </ul>
        {invitesList.total ? (
          <Pagination
            page={invitesList.page}
            pageCount={invitesList.pageCount}
            total={invitesList.total}
            pageSize={invitesList.pageSize}
            onPageChange={invitesList.setPage}
            onPageSizeChange={invitesList.setPageSize}
          />
        ) : null}
      </Card>
    </Page>
  );
}

const ROLE_DESCRIPTIONS: Record<string, string> = {
  Viewer: "Read-only visibility into cash, invoices, and reports.",
  Accountant: "Day-to-day ledger, billing edits, and AI tools.",
  "Finance Manager": "Runs finance ops, expense approvals, and audit.",
  Admin: "Manages team members, roles, and company settings.",
  Owner: "Full workspace control including subscription & billing.",
};

const PERMISSION_META: Record<Permission, { group: string; detail: string }> = {
  dashboard: { group: "Overview & Finance", detail: "Access main dashboard and financial health score." },
  "finance.read": { group: "Overview & Finance", detail: "View bank accounts, cash flow, transactions, expenses, and budgets." },
  "finance.write": { group: "Overview & Finance", detail: "Create, edit, and archive accounts, transactions, expenses, and budgets." },
  "expense.approve": { group: "Overview & Finance", detail: "Approve or reject employee expense claims and post ledger debits." },
  "billing.read": { group: "Billing & Collections", detail: "View clients, invoices, payment links, and payment history." },
  "billing.write": { group: "Billing & Collections", detail: "Issue invoices, record payments, and manage recurring billing." },
  ai: { group: "Intelligence & Compliance", detail: "Use Finance Copilot, forecasting, anomaly detection, and AI reports." },
  reports: { group: "Intelligence & Compliance", detail: "View and export P&L, cash flow, and GST financial reports." },
  audit: { group: "Intelligence & Compliance", detail: "Inspect the organization activity and security audit trail." },
  team: { group: "Workspace Administration", detail: "Invite, remove, and manage workspace team members." },
  roles: { group: "Workspace Administration", detail: "Modify permission grants for lower-ranked roles." },
  org: { group: "Workspace Administration", detail: "Edit company profile, GSTIN, address, and integrations." },
  subscription: { group: "Workspace Administration", detail: "Manage workspace plan, seats, and subscription billing." },
  support: { group: "Workspace Administration", detail: "Create, view, and reply to workspace support tickets." },
  self: { group: "Workspace Administration", detail: "Manage personal profile and notification settings." },
  platform: { group: "Workspace Administration", detail: "Platform-level administration." },
};

const PERMISSION_GROUPS = [
  "Overview & Finance",
  "Billing & Collections",
  "Intelligence & Compliance",
  "Workspace Administration",
] as const;

export function RolesPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Roles and permissions" variant="form" />;
  if (!ws.org || !ws.session) return null;

  const rank = ROLE_RANK[ws.session.role] ?? 0;
  const totalPerms = PERMISSION_ROWS.length;

  return (
    <Page
      eyebrow="Workspace"
      title="Roles and permissions"
      description="Fine-grained access control for every role in your workspace. Higher-ranked roles can adjust permissions for roles below them; Owner stays fully enabled."
    >
      {/* Role Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROLE_ORDER.map((role) => {
          const isCurrent = ws.session?.role === role;
          const isEditable = role !== "Owner" && rank > (ROLE_RANK[role] ?? 0);
          const enabledCount = PERMISSION_ROWS.filter((row) => can(role, row.id, ws.state, ws.orgId)).length;
          const memberCount = ws.members.filter((m) => m.role === role).length;
          const pct = Math.round((enabledCount / totalPerms) * 100);

          return (
            <div
              key={role}
              className={cn(
                "app-panel flex flex-col justify-between rounded-2xl p-4 transition",
                isCurrent ? "border-teal/40 ring-1 ring-teal/20" : "",
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-navy">
                    <UserRound className="h-3.5 w-3.5 text-teal" strokeWidth={2.25} aria-hidden />
                    {role}
                  </span>
                  {isCurrent ? (
                    <span className="rounded-full bg-teal/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal">
                      You
                    </span>
                  ) : isEditable ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                      Editable
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                      <Lock className="h-2.5 w-2.5" aria-hidden />
                      Locked
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{ROLE_DESCRIPTIONS[role]}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-line/70">
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                  <span>{enabledCount} / {totalPerms} access</span>
                  <span>{memberCount} {memberCount === 1 ? "member" : "members"}</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      role === "Owner" ? "bg-navy" : "bg-teal",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Grouped Permission Matrix */}
      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-mist/40 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-white text-teal ring-1 ring-line">
              <Shield className="h-4 w-4" strokeWidth={2.2} aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-navy">Permission matrix</h2>
              <p className="text-xs text-muted">Toggle switches take effect immediately for all members in that role.</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal" />
              Enabled
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              Off
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3 w-3 text-slate-400" aria-hidden />
              Locked by hierarchy
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-white text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pl-5 pr-4 w-[38%]">Capability</th>
                {ROLE_ORDER.map((role) => {
                  const isCurrent = ws.session?.role === role;
                  return (
                    <th key={role} className="px-3 py-3 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center justify-center gap-1",
                          isCurrent ? "text-teal" : "text-slate-600",
                        )}
                      >
                        {role}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_GROUPS.map((group) => {
                const rows = PERMISSION_ROWS.filter((row) => PERMISSION_META[row.id]?.group === group);
                if (!rows.length) return null;
                return (
                  <FragmentGroup key={group} title={group} colSpan={ROLE_ORDER.length + 1}>
                    {rows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-line/70 transition-colors hover:bg-mist/40"
                      >
                        <td className="py-3.5 pl-5 pr-4">
                          <p className="font-semibold text-navy">{row.label}</p>
                          <p className="mt-0.5 text-xs text-muted">{PERMISSION_META[row.id]?.detail}</p>
                        </td>
                        {ROLE_ORDER.map((role) => {
                          const enabled = can(role, row.id, ws.state, ws.orgId);
                          const editable = role !== "Owner" && rank > (ROLE_RANK[role] ?? 0);
                          return (
                            <td key={role} className="px-3 py-3.5 text-center">
                              {editable ? (
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={enabled}
                                  aria-label={`${role} ${row.label}`}
                                  onClick={() => setRoleGrant(role, row.id as Permission, !enabled)}
                                  className={cn(
                                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal/40 focus-visible:ring-offset-2",
                                    enabled ? "bg-teal" : "bg-slate-200 hover:bg-slate-300",
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                                      enabled ? "translate-x-5" : "translate-x-0",
                                    )}
                                  />
                                </button>
                              ) : (
                                <span
                                  title={
                                    role === "Owner"
                                      ? "Owner always retains full workspace access"
                                      : "Only higher-ranked roles can edit this permission"
                                  }
                                  className={cn(
                                    "inline-flex h-6 w-11 items-center justify-center rounded-full text-xs",
                                    enabled
                                      ? "bg-navy/10 text-navy"
                                      : "bg-slate-100 text-slate-400",
                                  )}
                                >
                                  {enabled ? (
                                    <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden />
                                  ) : (
                                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                                  )}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </FragmentGroup>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </Page>
  );
}

function FragmentGroup({
  title,
  colSpan,
  children,
}: {
  title: string;
  colSpan: number;
  children: React.ReactNode;
}) {
  return (
    <>
      <tr className="border-t border-line bg-mist/60">
        <td
          colSpan={colSpan}
          className="px-5 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500"
        >
          {title}
        </td>
      </tr>
      {children}
    </>
  );
}

export function AnnouncementsPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const role = ws.session?.role ?? "";
  const isOwnerOrAdmin = role === "Owner" || role === "Admin";
  const visibleAnnouncements = ws.state.announcements.filter((item) =>
    item.audience === "Owners and admins" ? isOwnerOrAdmin : true,
  );
  const list = useListQuery({
    rows: visibleAnnouncements,
    searchKeys: ["title", "body"],
    initialFilters: { audience: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Announcements" variant="cards" />;
  if (!ws.session) return null;
  const audienceOptions = filterOptionsFromValues(visibleAnnouncements.map((item) => item.audience));
  return (
    <Page
      eyebrow="Workspace"
      title="Announcements"
      description="Platform updates and notices shared with your workspace."
    >
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search title or message"
        resultCount={list.total}
        filters={
          audienceOptions.length > 2
            ? [
                {
                  id: "audience",
                  label: "Audience",
                  asSelect: true,
                  options: audienceOptions,
                },
              ]
            : undefined
        }
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <div className="space-y-3">
        {list.visible.length === 0 ? (
          <Card className="py-10 text-center">
            <p className="text-sm font-medium text-navy">No announcements match.</p>
            <p className="mt-1 text-xs text-slate-500">Try clearing search or filters.</p>
          </Card>
        ) : (
          list.visible.map((item) => (
            <Card key={item.id}>
              <p className="font-semibold text-navy">{item.title}</p>
              <p className="text-sm text-slate-600">{item.body}</p>
              <p className="mt-1 text-xs text-slate-400">
                {item.audience} · {formatWhen(item.createdAt)}
              </p>
            </Card>
          ))
        )}
      </div>
      {list.total > 0 ? (
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          total={list.total}
          pageSize={list.pageSize}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      ) : null}
    </Page>
  );
}

export function NotificationsPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.notifications,
    searchKeys: ["title", "body"],
    initialFilters: { read: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Notifications" variant="table" />;
  if (!ws.session) return null;
  return (
    <Page
      eyebrow="Workspace"
      title="Notifications"
      actions={<Button variant="outline" onClick={() => markAllNotificationsRead()}>Mark all read</Button>}
    >
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search title or message"
        resultCount={list.total}
        filters={[
          {
            id: "read",
            label: "Read",
            options: [
              { value: "all", label: "All" },
              { value: "false", label: "Unread" },
              { value: "true", label: "Read" },
            ],
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <div className="space-y-2">
        {list.visible.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            onClick={() => markNotificationRead(item.id)}
            className={`block rounded-2xl border px-4 py-3 ${item.read ? "border-line bg-white" : "border-teal/40 bg-teal/5"}`}
          >
            <p className="font-semibold text-navy">{item.title}</p>
            <p className="text-sm text-slate-600">{item.body}</p>
            <p className="mt-1 text-xs text-slate-400">{formatWhen(item.createdAt)}</p>
          </Link>
        ))}
        {!list.total ? <Card><p className="text-sm text-slate-500">You are caught up.</p></Card> : null}
      </div>
      {list.total ? (
        <Card className="overflow-hidden p-0">
          <Pagination
            page={list.page}
            pageCount={list.pageCount}
            total={list.total}
            pageSize={list.pageSize}
            onPageChange={list.setPage}
            onPageSizeChange={list.setPageSize}
          />
        </Card>
      ) : null}
    </Page>
  );
}

export function PreferencesPage() {
  const ws = useWorkspace();
  const current = ws.state.preferences.find((item) => item.userId === ws.session?.id);
  const [prefs, setPrefs] = useState({
    emailInvoices: current?.emailInvoices ?? true,
    emailOverdue: current?.emailOverdue ?? true,
    emailDigest: current?.emailDigest ?? true,
    productUpdates: current?.productUpdates ?? false,
  });
  const [saved, setSaved] = useState(false);
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Notification settings" variant="form" />;
  if (!ws.session) return null;

  const enabledCount = Object.values(prefs).filter(Boolean).length;
  const groups: {
    title: string;
    description: string;
    rows: {
      key: keyof typeof prefs;
      label: string;
      detail: string;
      icon: LucideIcon;
    }[];
  }[] = [
    {
      title: "Collections & cash",
      description: "Alerts tied to invoices, overdue balances, and weekly finance summaries.",
      rows: [
        {
          key: "emailInvoices",
          label: "Invoice activity",
          detail: "Sent, viewed, paid, and failed payment events for invoices you own or follow.",
          icon: FileText,
        },
        {
          key: "emailOverdue",
          label: "Overdue alerts",
          detail: "Same-day notice when an invoice crosses due, plus escalation reminders.",
          icon: Bell,
        },
        {
          key: "emailDigest",
          label: "Weekly digest",
          detail: "Monday summary of cash in, cash out, open AR, and collection velocity.",
          icon: Mail,
        },
      ],
    },
    {
      title: "Product",
      description: "Occasional updates about Cashmind features — never client or ledger noise.",
      rows: [
        {
          key: "productUpdates",
          label: "Product updates",
          detail: "New capabilities, improvements, and important workspace changes.",
          icon: Megaphone,
        },
      ],
    },
  ];

  return (
    <Page
      eyebrow="Workspace"
      title="Notification settings"
      description="Choose which alerts you receive for invoices, overdue balances, and product updates."
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-5">
          {groups.map((group) => (
            <Card key={group.title} className="overflow-hidden p-0">
              <div className="border-b border-line bg-mist/40 px-5 py-4 sm:px-6">
                <p className="font-display text-base font-semibold text-navy">{group.title}</p>
                <p className="mt-1 text-sm text-muted">{group.description}</p>
              </div>
              <ul className="divide-y divide-line">
                {group.rows.map((row) => {
                  const Icon = row.icon;
                  const on = prefs[row.key];
                  return (
                    <li key={row.key}>
                      <label className="flex cursor-pointer items-start gap-4 px-5 py-4 transition hover:bg-mist/50 sm:items-center sm:px-6">
                        <span
                          className={cn(
                            "mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border sm:mt-0",
                            on
                              ? "border-teal/25 bg-teal/10 text-teal"
                              : "border-line bg-white text-slate-400",
                          )}
                        >
                          <Icon className="h-[18px] w-[18px]" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-navy">{row.label}</span>
                          <span className="mt-0.5 block text-sm leading-relaxed text-muted">{row.detail}</span>
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={on}
                          aria-label={row.label}
                          onClick={(event) => {
                            event.preventDefault();
                            setPrefs({ ...prefs, [row.key]: !on });
                            setSaved(false);
                          }}
                          className={cn(
                            "relative mt-1 h-7 w-12 shrink-0 rounded-full transition sm:mt-0",
                            on ? "bg-teal" : "bg-slate-200",
                          )}
                        >
                          <span
                            className={cn(
                              "absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition",
                              on && "translate-x-5",
                            )}
                          />
                        </button>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <Card className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal">Delivery</p>
              <p className="mt-2 font-display text-lg font-semibold text-navy">Email channel</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Alerts go to <span className="font-medium text-navy">{ws.session.email}</span>.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-mist/50 px-3.5 py-3">
              <p className="text-xs font-medium text-muted">Enabled right now</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-navy">
                {enabledCount}
                <span className="text-base font-semibold text-muted"> / 4</span>
              </p>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                savePreferences(prefs);
                setSaved(true);
                toastSuccess("Preferences saved", "Your notification settings were updated.");
              }}
            >
              {saved ? "Saved" : "Save preferences"}
            </Button>
            <p className="text-xs leading-relaxed text-muted">
              Changes apply to this account only. Workspace admins cannot see your private alert choices.
            </p>
          </Card>
        </aside>
      </div>
    </Page>
  );
}

export function OrgSettingsPage() {
  const ws = useWorkspace();
  const org = ws.org;
  const [form, setForm] = useState({
    name: org?.name ?? "",
    legalName: org?.legalName ?? "",
    industry: org?.industry ?? "",
    gstin: org?.gstin ?? "",
    address: org?.address ?? "",
    website: org?.website ?? "",
  });
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Company settings" variant="form" />;
  if (!org) return null;
  return (
    <Page eyebrow="Workspace" title="Company settings" description="Name, GSTIN, and address used on the workspace.">
      <Card>
        <form
          className="grid gap-3 md:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const nextErrors = validateOrganizationForm(form);
            setErrors(nextErrors);
            if (Object.keys(nextErrors).length) {
              setSaved(false);
              return;
            }
            updateOrganization(form);
            setSaved(true);
          }}
        >
          {(
            [
              ["name", "Display name"],
              ["legalName", "Legal name"],
              ["industry", "Industry"],
              ["gstin", "GSTIN"],
              ["address", "Address"],
              ["website", "Website"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label} error={errors[key]}>
              <input
                className={inputClass(errors[key])}
                value={form[key]}
                onChange={(event) => {
                  setForm({ ...form, [key]: event.target.value });
                  if (errors[key]) setErrors((current) => ({ ...current, [key]: "" }));
                  setSaved(false);
                }}
                aria-invalid={Boolean(errors[key])}
              />
            </Field>
          ))}
          <div className="md:col-span-2">
            <Button type="submit">{saved ? "Saved" : "Save company"}</Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

export function ProfilePage() {
  const ws = useWorkspace();
  const user = ws.state.users.find((item) => item.id === ws.session?.id);
  const [name, setName] = useState(user?.name ?? "");
  const [title, setTitle] = useState(user?.title ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNextPassword, setShowNextPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [profileErrors, setProfileErrors] = useState<FieldErrors>({});
  const [passwordErrors, setPasswordErrors] = useState<FieldErrors>({});
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Profile" variant="form" />;
  if (!user || !ws.session) return null;
  return (
    <Page eyebrow="Workspace" title="Profile" description="Manage your personal details, password, and two-factor authentication.">
      <Card>
        <form
          className="grid gap-3 md:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const nextErrors = validateProfileForm({ name, title, phone });
            setProfileErrors(nextErrors);
            if (Object.keys(nextErrors).length) {
              setMessage(null);
              return;
            }
            updateProfile({ name, title, phone });
            setMessage("Profile saved.");
          }}
        >
          <Input
            label="Name"
            name="name"
            value={name}
            error={profileErrors.name}
            onChange={(event) => {
              setName(event.target.value);
              if (profileErrors.name) setProfileErrors((current) => ({ ...current, name: "" }));
            }}
          />
          <Input label="Title" name="title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <Input
            label="Phone"
            name="phone"
            value={phone}
            error={profileErrors.phone}
            onChange={(event) => {
              setPhone(event.target.value);
              if (profileErrors.phone) setProfileErrors((current) => ({ ...current, phone: "" }));
            }}
          />
          <div className="md:col-span-2"><Button type="submit">Save profile</Button></div>
        </form>
      </Card>
      <Card>
        <form
          className="grid gap-3 md:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const nextErrors = validatePasswordChange({ currentPassword, nextPassword });
            if (
              currentPassword.trim() &&
              user.password !== currentPassword &&
              !nextErrors.currentPassword
            ) {
              nextErrors.currentPassword = "Current password is wrong.";
            }
            setPasswordErrors(nextErrors);
            if (Object.keys(nextErrors).length) {
              setMessage(null);
              return;
            }
            const result = changePassword(currentPassword, nextPassword);
            if (result) {
              setMessage(null);
              if (result.toLowerCase().includes("current")) {
                setPasswordErrors({ currentPassword: result });
              } else {
                setPasswordErrors({ nextPassword: result });
              }
              return;
            }
            setMessage("Password updated.");
            setCurrentPassword("");
            setNextPassword("");
            setPasswordErrors({});
          }}
        >
          <PasswordInput
            id="current-password"
            label="Current password"
            name="current"
            autoComplete="current-password"
            value={currentPassword}
            error={passwordErrors.currentPassword}
            show={showCurrentPassword}
            onToggle={() => setShowCurrentPassword((value) => !value)}
            onChange={(value) => {
              setCurrentPassword(value);
              if (passwordErrors.currentPassword) {
                setPasswordErrors((current) => ({ ...current, currentPassword: "" }));
              }
            }}
          />
          <PasswordInput
            id="next-password"
            label="New password"
            name="next"
            autoComplete="new-password"
            value={nextPassword}
            error={passwordErrors.nextPassword}
            show={showNextPassword}
            onToggle={() => setShowNextPassword((value) => !value)}
            onChange={(value) => {
              setNextPassword(value);
              if (passwordErrors.nextPassword) {
                setPasswordErrors((current) => ({ ...current, nextPassword: "" }));
              }
            }}
          />
          <div className="md:col-span-2"><Button type="submit" variant="outline">Change password</Button></div>
        </form>
      </Card>
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-navy">Two-factor authentication</p>
            <p className="text-sm text-muted">When enabled, sign-in challenges use your authenticator or backup codes.</p>
          </div>
          <Button variant="outline" onClick={() => setTwoFactor(!user.twoFactorEnabled)}>
            {user.twoFactorEnabled ? "Turn off" : "Turn on"}
          </Button>
        </div>
      </Card>
      {message ? <p className="text-sm text-teal">{message}</p> : null}
    </Page>
  );
}

export function SubscriptionPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Subscription" variant="form" />;
  if (!ws.org) return null;
  const seats = ws.members.length;
  return (
    <Page eyebrow="Workspace" title="Subscription" description={`${ws.org.name} is on the ${ws.org.plan} plan. Switch plans anytime — billing updates immediately for this workspace.`}>
      <div className="grid gap-3 lg:grid-cols-3">
        {ws.state.plans.filter((plan) => plan.name !== "Trial").map((plan) => {
          const current = ws.org?.plan === plan.name;
          return (
            <Card key={plan.id} className={current ? "ring-2 ring-teal" : ""}>
              <p className="text-xs uppercase tracking-wide text-teal">{current ? "Current" : "Plan"}</p>
              <h2 className="font-display text-xl font-bold text-navy">{plan.name}</h2>
              <p className="mt-1 font-display text-2xl font-bold text-navy">{inr(plan.price)}<span className="text-sm font-medium text-slate-500"> / month</span></p>
              <p className="mt-2 text-sm text-slate-600">{plan.blurb}</p>
              <p className="mt-2 text-xs text-slate-500">{seats} seats used · {plan.seats} included</p>
              <Button className="mt-4" variant={current ? "outline" : "primary"} disabled={current} onClick={() => setPlan(plan.name)}>
                {current ? "Current plan" : "Switch to this plan"}
              </Button>
            </Card>
          );
        })}
      </div>
      <Card>
        <p className="text-sm text-slate-600">
          Listed price for the current plan: {inr(planByName(ws.state, ws.org.plan)?.price ?? 0)}.
        </p>
      </Card>
    </Page>
  );
}

export function WorkspacesPage() {
  const ws = useWorkspace();
  const router = useRouter();
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Workspaces" variant="form" />;
  if (!ws.session) return null;
  const mine = ws.state.memberships.filter((item) => item.userId === ws.session?.id);
  return (
    <Page eyebrow="Workspace" title="Workspaces" description="Switch between companies you belong to. Your role and permissions follow the selected workspace.">
      <div className="grid gap-3 md:grid-cols-2">
        {mine.map((membership) => {
          const org = ws.state.organizations.find((item) => item.id === membership.organizationId);
          const active = membership.organizationId === ws.session?.organizationId;
          if (!org && membership.organizationId !== "platform") return null;
          return (
            <Card key={membership.id}>
              <p className="font-display text-lg font-bold text-navy">{org?.name ?? "Cashmind Platform"}</p>
              <p className="text-sm text-slate-500">{membership.role}{org ? ` · ${org.plan}` : ""}</p>
              <Button
                className="mt-4"
                variant={active ? "outline" : "primary"}
                disabled={active || membership.organizationId === "platform"}
                onClick={() => {
                  const next = switchWorkspace(membership.organizationId);
                  if (next) router.push(next);
                }}
              >
                {active ? "Current workspace" : "Switch"}
              </Button>
            </Card>
          );
        })}
      </div>
    </Page>
  );
}

export function IntegrationsPage() {
  const ws = useWorkspace();
  const ready = usePageReady(0, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Integrations" variant="cards" />;
  if (!ws.org) return null;
  const items = [
    {
      title: "Email delivery",
      detail: "Invoice sends, reminders, and invites queue through your mail provider API.",
      status: "Connected · Simulated",
    },
    {
      title: "Payments",
      detail: "UPI and card collections settle through your payment gateway webhooks.",
      status: "Connected · Simulated",
    },
    {
      title: "Bank feeds",
      detail: "Account balances and transactions sync from connected business accounts.",
      status: "Connected · Simulated",
    },
  ];
  return (
    <Page
      eyebrow="Workspace"
      title="Integrations"
      description="Production connects these providers over API. In this build, workflows complete with simulated delivery so investors can walk the full path."
    >
      <div className="grid gap-4 lg:grid-cols-3">
        {items.map((item) => (
          <Card key={item.title} className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-navy">{item.title}</h2>
              <StatusBadge value="active" />
            </div>
            <p className="text-sm leading-relaxed text-muted">{item.detail}</p>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal">{item.status}</p>
          </Card>
        ))}
      </div>
    </Page>
  );
}

export function OnboardingFields() {
  const [company, setCompany] = useState("");
  const [industry, setIndustry] = useState("Retail");
  const [errors, setErrors] = useState<FieldErrors>({});
  const router = useRouter();
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const nextErrors = validateOnboardingForm({ company, industry });
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;
        completeOnboarding(company, industry);
        router.push("/app");
      }}
    >
      <Input
        label="Company name"
        name="company"
        value={company}
        error={errors.company}
        onChange={(event) => {
          setCompany(event.target.value);
          if (errors.company) setErrors((current) => ({ ...current, company: "" }));
        }}
      />
      <Input
        label="Industry"
        name="industry"
        value={industry}
        error={errors.industry}
        onChange={(event) => {
          setIndustry(event.target.value);
          if (errors.industry) setErrors((current) => ({ ...current, industry: "" }));
        }}
      />
      <Button type="submit" className="w-full">Open workspace</Button>
    </form>
  );
}

function PasswordInput({
  id,
  label,
  name,
  autoComplete,
  value,
  error,
  show,
  onToggle,
  onChange,
}: {
  id: string;
  label: string;
  name: string;
  autoComplete: string;
  value: string;
  error?: string;
  show: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
}) {
  const showError = Boolean(error?.trim());

  return (
    <label className="block space-y-1.5" htmlFor={id}>
      <FieldLabel label={label} className="text-[11px] text-slate-500" />
      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={showError}
          aria-describedby={showError ? `${id}-error` : undefined}
          className={cn(
            "h-11 w-full rounded-xl border bg-white px-3.5 pr-11 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:ring-4",
            showError
              ? "border-rose-400 focus:border-rose-400 focus:ring-rose-100"
              : "border-line focus:border-teal focus:ring-teal/15",
          )}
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
      {showError ? (
        <span id={`${id}-error`} className="block text-xs text-rose-600">
          {error}
        </span>
      ) : null}
    </label>
  );
}
