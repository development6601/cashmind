"use client";

import { BackLink, Card, DataTable, Field, FormSection, ListToolbar, Page, PageLoadingSkeleton, Pagination, Stat, StatusBadge, fieldClass, inputClass } from "@/components/app/ui";
import { AdminAnalyticsView } from "@/components/pages/admin-analytics";
import { AdminDashboardView } from "@/components/pages/admin-dashboard";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import {
  closeTicket,
  createTenant,
  publishAnnouncement,
  replyTicket,
  saveGlobalSettings,
  setTenantPlan,
  suspendOrganization,
} from "@/lib/actions";
import { useDemoState } from "@/lib/demo-store";
import { formatDate, formatWhen, inr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { filterOptionsFromValues, useListQuery } from "@/lib/use-list-query";
import { usePageReady } from "@/lib/use-page-ready";
import {
  type FieldErrors,
  validateAnnouncementForm,
  validateGlobalSettingsForm,
  validateRequiredMessage,
  validateTenantForm,
} from "@/lib/validation";
import { Building2, CheckCircle2, Inbox, LifeBuoy, Mail, Search, Send, ShieldAlert, UserPlus } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

type TicketFilter = "all" | "open" | "pending" | "closed";

const priorityAccent: Record<string, string> = {
  high: "bg-rose-500",
  medium: "bg-amber-500",
  low: "bg-sky-500",
};

function planPrice(state: ReturnType<typeof useDemoState>, name: string) {
  if (name === "Trial") return 0;
  return state.plans.find((plan) => plan.name === name)?.price ?? 0;
}

export function AdminDashboardPage() {
  return <AdminDashboardView />;
}

export function AdminOrgsPage() {
  const state = useDemoState();
  const [name, setName] = useState("");
  const [plan, setPlan] = useState("Starter");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const ready = usePageReady(2000, "admin-orgs");
  const list = useListQuery({
    rows: state.organizations,
    searchKeys: ["name", "industry"],
    initialFilters: { status: "all", plan: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Organizations" variant="table" />;
  return (
    <Page eyebrow="Platform" title="Organizations" description="Provision new company workspaces, change plans, or suspend access when needed.">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const nextErrors = validateTenantForm({ name, ownerName, ownerEmail });
          setErrors(nextErrors);
          if (Object.keys(nextErrors).length) {
            setError("Please fix the highlighted fields.");
            return;
          }
          const message = createTenant({ name, plan, ownerName, ownerEmail });
          setError(message);
          if (!message) {
            setName("");
            setOwnerName("");
            setOwnerEmail("");
            setErrors({});
          }
        }}
      >
        <FormSection
          title="Create organization"
          description="New tenants get a workspace, plan, and an owner account ready to sign in."
          actions={<Button type="submit">Create organization</Button>}
        >
          <Field label="Company" error={errors.name}>
            <input
              className={inputClass(errors.name)}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) setErrors((current) => ({ ...current, name: "" }));
              }}
            />
          </Field>
          <Field label="Plan">
            <Select
              value={plan}
              onChange={setPlan}
              options={state.plans.map((item) => item.name)}
            />
          </Field>
          <Field label="Owner name" error={errors.ownerName}>
            <input
              className={inputClass(errors.ownerName)}
              value={ownerName}
              onChange={(event) => {
                setOwnerName(event.target.value);
                if (errors.ownerName) setErrors((current) => ({ ...current, ownerName: "" }));
              }}
            />
          </Field>
          <Field label="Owner email" error={errors.ownerEmail}>
            <input
              className={inputClass(errors.ownerEmail)}
              value={ownerEmail}
              onChange={(event) => {
                setOwnerEmail(event.target.value);
                if (errors.ownerEmail) setErrors((current) => ({ ...current, ownerEmail: "" }));
              }}
            />
          </Field>
        </FormSection>
        {error ? <p className="mt-2 text-sm text-rose-700">{error}</p> : null}
      </form>
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search company or industry"
        resultCount={list.total}
        filters={[
          {
            id: "status",
            label: "Status",
            asSelect: true,
            options: filterOptionsFromValues(state.organizations.map((org) => org.status)),
          },
          {
            id: "plan",
            label: "Plan",
            asSelect: true,
            options: filterOptionsFromValues(state.organizations.map((org) => org.plan)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[{ header: "Company" }, { header: "Plan" }, { header: "Status" }, { header: "" }]}
        rows={list.visible.map((org) => [
          <Link key={org.id} href={`/admin/organizations/${org.id}`} className="font-semibold text-navy hover:text-teal">{org.name}</Link>,
          org.plan,
          <StatusBadge value={org.status} />,
          <button className="text-sm font-semibold text-teal" onClick={() => suspendOrganization(org.id, org.status !== "suspended")}>
            {org.status === "suspended" ? "Restore" : "Suspend"}
          </button>,
        ])}
        empty="No organizations."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

export function AdminOrgDetailPage() {
  const state = useDemoState();
  const params = useParams<{ id: string }>();
  const org = state.organizations.find((item) => item.id === params.id);
  const ready = usePageReady(2000, `admin-org-${params.id}`);
  if (!ready) return <PageLoadingSkeleton title={org?.name ?? "Organization"} variant="detail" />;
  if (!org) return <Page title="Organization not found"><BackLink href="/admin/organizations">All organizations</BackLink></Page>;
  const people = state.memberships.filter((item) => item.organizationId === org.id);
  const invoices = state.invoices.filter((item) => item.organizationId === org.id);
  return (
    <Page eyebrow={org.industry || "Company"} title={org.name} description={`${org.legalName || org.name} · ${org.plan}`} actions={<BackLink href="/admin/organizations">All organizations</BackLink>}>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge value={org.status} />
        <span className="text-sm text-slate-500">Joined {formatDate(org.createdAt)}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Users" value={String(people.length)} />
        <Stat label="Invoices" value={String(invoices.length)} />
        <Stat label="Plan price" value={inr(planPrice(state, org.plan))} />
      </div>
      <Card>
        <p className="text-sm text-slate-600">{org.address || "No address yet."}</p>
        <p className="mt-1 text-sm text-slate-600">{org.gstin || "No GSTIN"} · {org.website || "No website"}</p>
        <Button className="mt-4" variant="outline" onClick={() => suspendOrganization(org.id, org.status !== "suspended")}>
          {org.status === "suspended" ? "Restore workspace" : "Suspend workspace"}
        </Button>
      </Card>
      <DataTable
        columns={[{ header: "User" }, { header: "Role" }]}
        rows={people.map((membership) => {
          const user = state.users.find((item) => item.id === membership.userId);
          return [user?.name ?? membership.userId, membership.role];
        })}
        empty="No users."
      />
    </Page>
  );
}

export function AdminUsersPage() {
  const state = useDemoState();
  const ready = usePageReady(2000, "admin-users");
  const list = useListQuery({
    rows: state.users,
    searchKeys: ["name", "email", "role"],
    initialFilters: { role: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Users" variant="table" />;
  return (
    <Page eyebrow="Platform" title="Users" description="Every account across tenant workspaces and the platform console.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search name, email, or role"
        resultCount={list.total}
        filters={[
          {
            id: "role",
            label: "Role",
            asSelect: true,
            options: filterOptionsFromValues(state.users.map((user) => user.role)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[{ header: "Name" }, { header: "Email" }, { header: "Role" }, { header: "Company" }]}
        rows={list.visible.map((user) => {
          const org = state.organizations.find((item) => item.id === user.organizationId);
          return [user.name, user.email, user.role, org?.name ?? "Platform"];
        })}
        empty="No users."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

export function AdminSubscriptionsPage() {
  const state = useDemoState();
  const ready = usePageReady(2000, "admin-subscriptions");
  const list = useListQuery({
    rows: state.organizations,
    searchKeys: ["name", "industry"],
    initialFilters: { status: "all", plan: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Subscriptions" variant="table" />;
  return (
    <Page eyebrow="Platform" title="Subscriptions" description="Plan on each company. Changes show up when that owner opens Subscription.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search company or industry"
        resultCount={list.total}
        filters={[
          {
            id: "status",
            label: "Status",
            asSelect: true,
            options: filterOptionsFromValues(state.organizations.map((org) => org.status)),
          },
          {
            id: "plan",
            label: "Plan",
            asSelect: true,
            options: filterOptionsFromValues(state.organizations.map((org) => org.plan)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[{ header: "Company" }, { header: "Status" }, { header: "Plan" }, { header: "Price", className: "text-right" }]}
        rows={list.visible.map((org) => [
          org.name,
          <StatusBadge value={org.status} />,
          <Select
            key={org.id}
            size="sm"
            value={org.plan}
            onChange={(next) => setTenantPlan(org.id, next)}
            options={state.plans.map((plan) => plan.name)}
          />,
          <span className="block text-right">{inr(planPrice(state, org.plan))}</span>,
        ])}
        empty="No subscriptions."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

export function AdminBillingPage() {
  const state = useDemoState();
  const ready = usePageReady(2000, "admin-billing");
  const list = useListQuery({
    rows: state.platformPayments,
    searchKeys: [
      "description",
      (payment) => state.organizations.find((item) => item.id === payment.organizationId)?.name ?? payment.organizationId,
    ],
    initialFilters: { status: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Billing and payments" variant="table" />;
  return (
    <Page eyebrow="Platform" title="Billing and payments" description="What Cashmind itself has collected from companies.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search company or description"
        resultCount={list.total}
        filters={[
          {
            id: "status",
            label: "Status",
            asSelect: true,
            options: filterOptionsFromValues(state.platformPayments.map((payment) => payment.status)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[{ header: "Date" }, { header: "Company" }, { header: "Description" }, { header: "Status" }, { header: "Amount", className: "text-right" }]}
        rows={list.visible.map((payment) => {
          const org = state.organizations.find((item) => item.id === payment.organizationId);
          return [
            formatDate(payment.date),
            org?.name ?? payment.organizationId,
            payment.description,
            <StatusBadge value={payment.status} />,
            <span className="block text-right">{inr(payment.amount)}</span>,
          ];
        })}
        empty="No platform payments."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

export function AdminAnalyticsPage() {
  return <AdminAnalyticsView />;
}

export function AdminTicketsPage() {
  const state = useDemoState();
  const [selected, setSelected] = useState(state.tickets[0]?.id ?? "");
  const [body, setBody] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const ready = usePageReady(2000, "admin-tickets");
  const list = useListQuery({
    rows: state.tickets,
    searchKeys: ["subject", "requester"],
    initialFilters: { status: "all" },
  });
  const filter = (list.filterValues.status ?? "all") as TicketFilter;

  const counts = {
    all: state.tickets.length,
    open: state.tickets.filter((item) => item.status === "open").length,
    pending: state.tickets.filter((item) => item.status === "pending").length,
    closed: state.tickets.filter((item) => item.status === "closed").length,
  };

  const ticket =
    list.filtered.find((item) => item.id === selected) ??
    list.filtered[0] ??
    state.tickets.find((item) => item.id === selected) ??
    state.tickets[0];

  const orgName = ticket
    ? state.organizations.find((org) => org.id === ticket.organizationId)?.name
    : undefined;

  useEffect(() => {
    if (ticket && ticket.id !== selected) setSelected(ticket.id);
  }, [ticket, selected]);

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [ticket?.id, ticket?.messages.length]);

  function sendReply() {
    if (!ticket || ticket.status === "closed") return;
    const nextErrors = validateRequiredMessage(body, "Reply");
    if (nextErrors.body) {
      setReplyError(nextErrors.body);
      return;
    }
    replyTicket(ticket.id, body);
    setBody("");
    setReplyError(null);
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      sendReply();
    }
  }

  if (!ready) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <PageLoadingSkeleton title="Support tickets" variant="inbox" />
      </div>
    );
  }

  const filters: { id: TicketFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "open", label: "Open" },
    { id: "pending", label: "Pending" },
    { id: "closed", label: "Closed" },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-canvas">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-4 border-b border-line bg-white px-4 py-4 sm:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal">Platform</p>
          <h1 className="font-display text-2xl font-bold text-navy">Support tickets</h1>
          <p className="mt-1 text-sm text-slate-600">
            {counts.open} open · {counts.pending} pending · reply stays after refresh
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => list.setFilter("status", item.id)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition",
                filter === item.id
                  ? "border-navy bg-navy text-white"
                  : "border-line bg-white text-slate-600 hover:border-navy/30 hover:text-navy",
              )}
            >
              {item.label}
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[11px] tabular-nums",
                  filter === item.id ? "bg-white/15 text-white" : "bg-mist text-slate-500",
                )}
              >
                {counts[item.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(220px,38%)_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-none">
        <aside className="flex min-h-0 flex-col border-b border-line bg-white lg:border-b-0 lg:border-r">
          <div className="shrink-0 border-b border-line p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={list.query}
                onChange={(event) => list.setQuery(event.target.value)}
                placeholder="Search subject or requester"
                className="h-10 w-full rounded-lg border border-line bg-mist/50 pl-9 pr-3 text-sm outline-none transition focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/15"
              />
            </label>
          </div>

          <div className="modern-scroll min-h-0 flex-1 overflow-y-auto">
            {list.filtered.length === 0 ? (
              <div className="grid h-full place-items-center px-6 py-12 text-center">
                <div>
                  <Inbox className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-navy">No tickets match</p>
                  <p className="mt-1 text-xs text-slate-500">Try another filter or clear the search.</p>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {list.visible.map((item) => {
                  const active = ticket?.id === item.id;
                  const org = state.organizations.find((entry) => entry.id === item.organizationId)?.name;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(item.id)}
                        className={cn(
                          "relative flex w-full gap-3 px-4 py-3.5 text-left transition",
                          active ? "bg-mist/80" : "hover:bg-mist/40",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                            priorityAccent[item.priority.toLowerCase()] ?? "bg-slate-300",
                          )}
                          title={`${item.priority} priority`}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-3">
                            <span className={cn("line-clamp-2 text-sm text-navy", active ? "font-bold" : "font-semibold")}>
                              {item.subject}
                            </span>
                            <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                              {formatWhen(item.createdAt)}
                            </span>
                          </span>
                          <span className="mt-1 block truncate text-xs text-slate-500">
                            {item.requester}
                            {org ? ` · ${org}` : ""}
                          </span>
                          <span className="mt-2 flex flex-wrap gap-1.5">
                            <StatusBadge value={item.status} />
                            <StatusBadge value={item.priority} />
                          </span>
                        </span>
                        {active ? <span className="absolute inset-y-0 left-0 w-0.5 bg-teal" /> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {list.filtered.length > 0 ? (
            <div className="shrink-0 border-t border-line bg-white">
              <Pagination
                page={list.page}
                pageCount={list.pageCount}
                total={list.total}
                pageSize={list.pageSize}
                onPageChange={list.setPage}
                onPageSizeChange={list.setPageSize}
              />
            </div>
          ) : null}
        </aside>

        <section className="flex min-h-0 flex-col bg-white">
          {ticket ? (
            <>
              <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-navy sm:text-xl">{ticket.subject}</h2>
                    <StatusBadge value={ticket.status} />
                    <StatusBadge value={ticket.priority} />
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {ticket.requester}
                    {orgName ? ` · ${orgName}` : ""} · opened {formatWhen(ticket.createdAt)}
                  </p>
                </div>
                {ticket.status !== "closed" ? (
                  <Button variant="outline" className="h-9 shrink-0 px-3" onClick={() => closeTicket(ticket.id)}>
                    <CheckCircle2 className="h-4 w-4" />
                    Close ticket
                  </Button>
                ) : null}
              </div>

              <div ref={threadRef} className="modern-scroll min-h-0 flex-1 space-y-4 overflow-y-auto bg-[linear-gradient(180deg,#f7fafc_0%,#ffffff_48%)] px-4 py-5 sm:px-6">
                {ticket.messages.map((message) => (
                  <article
                    key={message.id}
                    className={cn("flex", message.staff ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[min(100%,36rem)] rounded-2xl px-4 py-3 shadow-[0_10px_30px_-24px_rgba(18,52,86,0.55)]",
                        message.staff
                          ? "rounded-br-md bg-navy text-white"
                          : "rounded-bl-md border border-line bg-white text-ink",
                      )}
                    >
                      <div
                        className={cn(
                          "mb-1.5 flex items-center justify-between gap-4 text-[11px]",
                          message.staff ? "text-white/65" : "text-slate-500",
                        )}
                      >
                        <span className="font-semibold">{message.author}</span>
                        <span className="tabular-nums">{formatWhen(message.at)}</span>
                      </div>
                      <p className="text-sm leading-relaxed">{message.body}</p>
                    </div>
                  </article>
                ))}
              </div>

              <div className="shrink-0 border-t border-line bg-white px-4 py-4 sm:px-6">
                {ticket.status === "closed" ? (
                  <div className="flex items-center gap-2 rounded-xl border border-line bg-mist/60 px-4 py-3 text-sm text-slate-600">
                    <CheckCircle2 className="h-4 w-4 text-slate-400" />
                    This ticket is closed. The thread remains available for reference.
                  </div>
                ) : (
                  <>
                    <textarea
                      className={cn(
                        replyError ? inputClass(replyError) : fieldClass,
                        "min-h-[96px] resize-none py-3",
                      )}
                      value={body}
                      onChange={(event) => {
                        setBody(event.target.value);
                        if (replyError) setReplyError(null);
                      }}
                      onKeyDown={onComposerKeyDown}
                      placeholder="Write a reply… Ctrl/⌘ + Enter to send"
                      aria-invalid={Boolean(replyError)}
                    />
                    {replyError ? <p className="mt-1.5 text-xs text-rose-600">{replyError}</p> : null}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">Replies mark the ticket pending until closed.</p>
                      <Button onClick={sendReply} className="h-10 px-4">
                        <Send className="h-4 w-4" />
                        Reply
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="grid flex-1 place-items-center px-6 text-center">
              <div>
                <Inbox className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 font-display text-lg font-bold text-navy">Select a ticket</p>
                <p className="mt-1 text-sm text-slate-500">Choose a conversation from the queue to reply or close it.</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function AdminAuditPage() {
  const state = useDemoState();
  const ready = usePageReady(2000, "admin-audit");
  const platformLogs = state.auditLogs.filter((log) => log.scope === "platform");
  const list = useListQuery({
    rows: platformLogs,
    searchKeys: ["actor", "action", "detail"],
  });
  if (!ready) return <PageLoadingSkeleton title="Platform audit" variant="table" />;
  return (
    <Page eyebrow="Platform" title="Platform audit" description="Suspensions, plan changes, and announcements.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search actor, action, or detail"
        resultCount={list.total}
      />
      <DataTable
        columns={[{ header: "When" }, { header: "Actor" }, { header: "Action" }, { header: "Detail" }]}
        rows={list.visible.map((log) => [formatWhen(log.createdAt), log.actor, log.action, log.detail])}
        empty="No platform events."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

function SettingsSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative mt-1 h-7 w-12 shrink-0 rounded-full transition sm:mt-0",
        checked ? "bg-teal" : "bg-slate-200",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}

export function AdminSettingsPage() {
  const state = useDemoState();
  const [form, setForm] = useState(state.globalSettings);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const ready = usePageReady(2000, "admin-settings");
  if (!ready) return <PageLoadingSkeleton title="Global settings" variant="form" />;

  const selectedPlan = state.plans.find((plan) => plan.name === form.defaultPlan);
  const patch = (next: Partial<typeof form>) => {
    setForm({ ...form, ...next });
    setSaved(false);
  };

  return (
    <Page
      eyebrow="Platform"
      title="Global settings"
      description="Name, support contact, the plan new companies start on, and who can sign up."
    >
      <form
        className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const nextErrors = validateGlobalSettingsForm({
            platformName: form.platformName,
            supportEmail: form.supportEmail,
          });
          setErrors(nextErrors);
          if (Object.keys(nextErrors).length) {
            setSaved(false);
            return;
          }
          saveGlobalSettings(form);
          setSaved(true);
        }}
      >
        <div className="space-y-5">
          <Card className="overflow-hidden p-0">
            <div className="border-b border-line bg-mist/40 px-5 py-4 sm:px-6">
              <p className="font-display text-base font-semibold text-navy">Identity</p>
              <p className="mt-1 text-sm text-muted">Shown across the product and in support replies.</p>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Platform name" error={errors.platformName} hint="Appears in the app header and emails.">
                <input
                  className={inputClass(errors.platformName)}
                  value={form.platformName}
                  onChange={(event) => {
                    patch({ platformName: event.target.value });
                    if (errors.platformName) setErrors((current) => ({ ...current, platformName: "" }));
                  }}
                />
              </Field>
              <Field label="Support email" error={errors.supportEmail} hint="Where companies reach the platform team.">
                <input
                  className={inputClass(errors.supportEmail)}
                  type="email"
                  value={form.supportEmail}
                  onChange={(event) => {
                    patch({ supportEmail: event.target.value });
                    if (errors.supportEmail) setErrors((current) => ({ ...current, supportEmail: "" }));
                  }}
                />
              </Field>
            </div>
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="border-b border-line bg-mist/40 px-5 py-4 sm:px-6">
              <p className="font-display text-base font-semibold text-navy">New companies</p>
              <p className="mt-1 text-sm text-muted">The plan assigned when a workspace is created.</p>
            </div>
            <div className="p-5 sm:max-w-md sm:p-6">
              <Field label="Default plan" hint={selectedPlan?.blurb}>
                <Select
                  value={form.defaultPlan}
                  onChange={(next) => patch({ defaultPlan: next })}
                  options={state.plans.map((plan) => plan.name)}
                />
              </Field>
            </div>
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="border-b border-line bg-mist/40 px-5 py-4 sm:px-6">
              <p className="font-display text-base font-semibold text-navy">Access</p>
              <p className="mt-1 text-sm text-muted">Control signups and whether the platform is in maintenance.</p>
            </div>
            <ul className="divide-y divide-line">
              <li>
                <div className="flex items-start gap-4 px-5 py-4 sm:items-center sm:px-6">
                  <span
                    className={cn(
                      "mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border sm:mt-0",
                      form.allowSignups
                        ? "border-teal/25 bg-teal/10 text-teal"
                        : "border-line bg-white text-slate-400",
                    )}
                  >
                    <UserPlus className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-navy">Allow new signups</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted">
                      New companies can create an account. Turn this off to pause public registration.
                    </span>
                  </span>
                  <SettingsSwitch
                    checked={form.allowSignups}
                    label="Allow new signups"
                    onChange={(allowSignups) => patch({ allowSignups })}
                  />
                </div>
              </li>
              <li>
                <div className="flex items-start gap-4 px-5 py-4 sm:items-center sm:px-6">
                  <span
                    className={cn(
                      "mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border sm:mt-0",
                      form.maintenanceMode
                        ? "border-amber-200 bg-amber-50 text-amber-700"
                        : "border-line bg-white text-slate-400",
                    )}
                  >
                    <ShieldAlert className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-navy">Maintenance mode</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted">
                      Marks the platform as under maintenance for operators reviewing this setting.
                    </span>
                  </span>
                  <SettingsSwitch
                    checked={form.maintenanceMode}
                    label="Maintenance mode"
                    onChange={(maintenanceMode) => patch({ maintenanceMode })}
                  />
                </div>
              </li>
            </ul>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <Card className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal">Preview</p>
              <p className="mt-2 font-display text-lg font-semibold text-navy">{form.platformName.trim() || "Untitled platform"}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">What these settings apply to right now.</p>
            </div>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
                <span className="min-w-0 break-all text-navy">{form.supportEmail.trim() || "No support email"}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
                <span className="text-navy">
                  Default plan <span className="font-semibold">{form.defaultPlan}</span>
                  {selectedPlan ? <span className="block text-xs text-muted">{selectedPlan.seats} seats</span> : null}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <UserPlus className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
                <span className="text-navy">{form.allowSignups ? "Signups are open" : "Signups are paused"}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
                <span className={form.maintenanceMode ? "font-medium text-amber-800" : "text-navy"}>
                  {form.maintenanceMode ? "Maintenance is on" : "Maintenance is off"}
                </span>
              </li>
            </ul>
            <Button type="submit" className="w-full">
              {saved ? "Saved" : "Save settings"}
            </Button>
            <p className="text-center text-xs text-muted">
              {saved ? "Settings saved for this session." : "Changes apply after you save."}
            </p>
          </Card>
        </aside>
      </form>
    </Page>
  );
}

export function AdminAnnouncementsPage() {
  const state = useDemoState();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("All workspaces");
  const [errors, setErrors] = useState<FieldErrors>({});
  const ready = usePageReady(2000, "admin-announcements");
  const list = useListQuery({
    rows: state.announcements,
    searchKeys: ["title", "body"],
    initialFilters: { audience: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Announcements" variant="cards" />;
  return (
    <Page eyebrow="Platform" title="Announcements" description="Publishing adds an in-app notification for every company user.">
      <form
        className="space-y-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const nextErrors = validateAnnouncementForm({ title, body });
          setErrors(nextErrors);
          if (Object.keys(nextErrors).length) return;
          publishAnnouncement(title, body, audience);
          setTitle("");
          setBody("");
          setErrors({});
        }}
      >
        <FormSection
          title="Publish announcement"
          description="Recipients see it in their in-app notifications list."
          actions={<Button type="submit">Publish</Button>}
        >
          <Field label="Title" error={errors.title}>
            <input
              className={inputClass(errors.title)}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (errors.title) setErrors((current) => ({ ...current, title: "" }));
              }}
            />
          </Field>
          <Field label="Audience">
            <Select
              value={audience}
              onChange={setAudience}
              options={["All workspaces", "Owners and admins"]}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Message" error={errors.body}>
              <textarea
                className={`${errors.body ? inputClass(errors.body) : fieldClass} h-24 py-2`}
                value={body}
                onChange={(event) => {
                  setBody(event.target.value);
                  if (errors.body) setErrors((current) => ({ ...current, body: "" }));
                }}
              />
            </Field>
          </div>
        </FormSection>
      </form>
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search title or message"
        resultCount={list.total}
        filters={[
          {
            id: "audience",
            label: "Audience",
            asSelect: true,
            options: filterOptionsFromValues(state.announcements.map((item) => item.audience)),
          },
        ]}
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
              <p className="mt-1 text-xs text-slate-400">{item.audience} · {formatWhen(item.createdAt)}</p>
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
