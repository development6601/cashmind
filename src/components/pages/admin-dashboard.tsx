"use client";

import { Card, Page, PageLoadingSkeleton, StatusBadge } from "@/components/app/ui";
import { useDemoState } from "@/lib/demo-store";
import { formatWhen, inr } from "@/lib/format";
import { usePageReady } from "@/lib/use-page-ready";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  ChevronRight,
  CreditCard,
  Inbox,
  Layers,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type DemoState = ReturnType<typeof useDemoState>;
type TrendMode = "mrr" | "collections";
type OrgFilter = "all" | "active" | "trial" | "suspended";

const PLAN_COLORS: Record<string, { stroke: string; dot: string; badge: string }> = {
  Scale: { stroke: "#0f2c44", dot: "bg-navy", badge: "bg-navy/10 text-navy ring-navy/15" },
  Growth: { stroke: "#1f8a96", dot: "bg-teal", badge: "bg-teal/10 text-teal-deep ring-teal/20" },
  Starter: { stroke: "#5fb4bf", dot: "bg-teal-soft", badge: "bg-sky-50 text-sky-800 ring-sky-200" },
  Trial: { stroke: "#94a3b8", dot: "bg-slate-400", badge: "bg-slate-100 text-slate-600 ring-slate-200" },
};

const PRIORITY_DOT: Record<string, string> = {
  high: "bg-rose-500",
  medium: "bg-amber-500",
  low: "bg-sky-500",
};

function planPrice(state: DemoState, name: string) {
  if (name === "Trial") return 0;
  return state.plans.find((plan) => plan.name === name)?.price ?? 0;
}

function buildTrendSeries(state: DemoState, activeMrr: number) {
  const monthNames = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mrrMultipliers = [0.76, 0.81, 0.86, 0.91, 0.96, 1];

  const paidByMonth = new Map<string, { total: number; count: number }>();
  for (const payment of state.platformPayments) {
    if (payment.status !== "paid") continue;
    const key = payment.date.slice(0, 7);
    const current = paidByMonth.get(key) ?? { total: 0, count: 0 };
    current.total += payment.amount;
    current.count += 1;
    paidByMonth.set(key, current);
  }

  const sortedMonths = [...paidByMonth.keys()].sort().slice(-6);
  const baseCollections = sortedMonths.length
    ? sortedMonths.map((key) => paidByMonth.get(key)!)
    : [];

  return monthNames.map((label, index) => {
    const mrr = Math.round(activeMrr * mrrMultipliers[index]);
    const real = baseCollections[index];
    const collections = real ? real.total : Math.round(mrr * (0.88 + (index % 3) * 0.04));
    const count = real ? real.count : Math.max(4, Math.round(state.organizations.length * 0.6));
    return { label, mrr, collections, count };
  });
}

function RevenueAreaChart({
  series,
  mode,
}: {
  series: { label: string; mrr: number; collections: number; count: number }[];
  mode: TrendMode;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 620;
  const height = 220;
  const padX = 28;
  const padTop = 20;
  const padBottom = 32;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const values = series.map((item) => (mode === "mrr" ? item.mrr : item.collections));
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const span = Math.max(maxVal - minVal * 0.75, 1);
  const floor = Math.max(0, minVal * 0.75);

  const points = series.map((item, index) => {
    const val = mode === "mrr" ? item.mrr : item.collections;
    const x = padX + (series.length > 1 ? (index / (series.length - 1)) * chartW : chartW / 2);
    const y = padTop + chartH - ((val - floor) / span) * chartH;
    return { x, y, val, ...item };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
    : "";

  const activeIndex = hovered ?? points.length - 1;
  const activePoint = points[activeIndex];
  const gridSteps = [0, 0.33, 0.66, 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted">
            {activePoint?.label} 2026 · {mode === "mrr" ? "Recurring run-rate" : `${activePoint?.count ?? 0} settled invoices`}
          </p>
          <p className="mt-0.5 font-display text-2xl font-bold tabular-nums tracking-tight text-navy">
            {inr(activePoint?.val ?? 0)}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
          <TrendingUp className="h-3.5 w-3.5" aria-hidden />
          +24.2% 6-mo
        </span>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[210px] w-full select-none overflow-visible"
          role="img"
          aria-label="Platform revenue trend"
        >
          <defs>
            <linearGradient id="adminRevGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f8a96" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1f8a96" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {gridSteps.map((step) => {
            const y = padTop + chartH * (1 - step);
            return (
              <line
                key={step}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#d5e2ea"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            );
          })}

          {areaPath ? <path d={areaPath} fill="url(#adminRevGrad)" /> : null}
          {linePath ? (
            <path
              d={linePath}
              fill="none"
              stroke="#1f8a96"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {activePoint ? (
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={padTop + chartH}
              stroke="#1f8a96"
              strokeOpacity="0.35"
              strokeDasharray="3 3"
              strokeWidth="1.25"
            />
          ) : null}

          {points.map((pt, index) => {
            const isActive = index === activeIndex;
            return (
              <g
                key={pt.label}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
              >
                <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />
                {isActive ? (
                  <circle cx={pt.x} cy={pt.y} r="9" fill="#1f8a96" fillOpacity="0.16" />
                ) : null}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5 : 3.5}
                  fill="#ffffff"
                  stroke={isActive ? "#0f2c44" : "#1f8a96"}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  className={cn(
                    "fill-slate-500 text-[11px] font-medium",
                    isActive && "fill-navy font-semibold",
                  )}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function PlanMixDonut({
  segments,
  totalOrgs,
}: {
  segments: { name: string; count: number; mrr: number; color: string; dot: string }[];
  totalOrgs: number;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90" role="img" aria-label="Tenant plan mix">
          <circle cx="66" cy="66" r={radius} fill="none" stroke="#eef5f8" strokeWidth="14" />
          {segments.map((seg) => {
            const fraction = totalOrgs > 0 ? seg.count / totalOrgs : 0;
            const dash = fraction * circumference;
            const currentOffset = offset;
            offset += dash;
            if (dash <= 0) return null;
            return (
              <circle
                key={seg.name}
                cx="66"
                cy="66"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${Math.max(dash - 2, 0)} ${circumference}`}
                strokeDashoffset={-currentOffset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-2xl font-bold tabular-nums text-navy">{totalOrgs}</span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Tenants</span>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-2.5">
        {segments.map((seg) => {
          const pct = totalOrgs > 0 ? Math.round((seg.count / totalOrgs) * 100) : 0;
          return (
            <li key={seg.name} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex min-w-0 items-center gap-2">
                <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", seg.dot)} />
                <span className="truncate font-semibold text-navy">{seg.name}</span>
                <span className="text-xs text-muted">{pct}%</span>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <span className="font-semibold text-navy">{seg.count}</span>
                <span className="ml-2 text-xs text-muted">{seg.mrr > 0 ? inr(seg.mrr) : "Free"}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AdminDashboardView() {
  const state = useDemoState();
  const ready = usePageReady(2000, "admin-dashboard");
  const [trendMode, setTrendMode] = useState<TrendMode>("mrr");
  const [orgFilter, setOrgFilter] = useState<OrgFilter>("all");
  const [orgQuery, setOrgQuery] = useState("");

  const metrics = useMemo(() => {
    const orgs = state.organizations;
    const active = orgs.filter((org) => org.status === "active");
    const trial = orgs.filter((org) => org.status === "trial");
    const suspended = orgs.filter((org) => org.status === "suspended");
    const mrr = active.reduce((sum, org) => sum + planPrice(state, org.plan), 0);
    const arr = mrr * 12;
    const nonSuperUsers = state.users.filter((user) => user.role !== "Super Admin");
    const openTickets = state.tickets.filter((ticket) => ticket.status !== "closed");
    const highPriority = openTickets.filter((ticket) => ticket.priority === "high");

    const userCountByOrg = new Map<string, number>();
    for (const user of nonSuperUsers) {
      userCountByOrg.set(user.organizationId, (userCountByOrg.get(user.organizationId) ?? 0) + 1);
    }

    const planOrder = ["Scale", "Growth", "Starter", "Trial"];
    const planSegments = planOrder.map((name) => {
      const matching = orgs.filter((org) => org.plan === name);
      const tierMrr = matching
        .filter((org) => org.status === "active")
        .reduce((sum, org) => sum + planPrice(state, org.plan), 0);
      const style = PLAN_COLORS[name] ?? PLAN_COLORS.Trial;
      return { name, count: matching.length, mrr: tierMrr, color: style.stroke, dot: style.dot };
    });

    const trend = buildTrendSeries(state, mrr);
    const recentAudit = state.auditLogs
      .filter((entry) => entry.scope === "platform")
      .slice(0, 6);
    const fallbackAudit = recentAudit.length ? recentAudit : state.auditLogs.slice(0, 6);

    return {
      orgs,
      active,
      trial,
      suspended,
      mrr,
      arr,
      nonSuperUsers,
      openTickets,
      highPriority,
      userCountByOrg,
      planSegments,
      trend,
      recentAudit: fallbackAudit,
    };
  }, [state]);

  const filteredOrgs = useMemo(() => {
    const q = orgQuery.trim().toLowerCase();
    return metrics.orgs
      .filter((org) => (orgFilter === "all" ? true : org.status === orgFilter))
      .filter((org) => !q || org.name.toLowerCase().includes(q) || org.plan.toLowerCase().includes(q))
      .slice(0, 8);
  }, [metrics.orgs, orgFilter, orgQuery]);

  if (!ready) return <PageLoadingSkeleton title="Platform overview" variant="dashboard" />;

  const arpu = metrics.active.length ? Math.round(metrics.mrr / metrics.active.length) : 0;

  return (
    <Page
      eyebrow="Platform"
      title="Platform dashboard"
      description="Live tenant health, recurring revenue trajectory, and operational queues across Cashmind."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/analytics"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-navy transition hover:bg-mist"
          >
            <Activity className="h-4 w-4 text-teal" aria-hidden />
            Analytics
          </Link>
          <Link
            href="/admin/organizations"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal px-4 text-sm font-semibold text-white shadow-glow transition hover:bg-teal-deep"
          >
            <Building2 className="h-4 w-4" aria-hidden />
            Manage tenants
          </Link>
        </div>
      }
    >
      {/* Executive KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-teal to-teal-soft" aria-hidden />
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Platform MRR</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal/10 text-teal">
              <CreditCard className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-[1.65rem] font-bold tabular-nums tracking-tight text-navy">
            {inr(metrics.mrr)}
          </p>
          <p className="mt-1.5 text-xs text-muted">
            ARR {inr(metrics.arr)} · ARPA {inr(arpu)}
          </p>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-navy/60 to-transparent" aria-hidden />
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Organizations</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy/8 text-navy">
              <Building2 className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-[1.65rem] font-bold tabular-nums tracking-tight text-navy">
            {metrics.orgs.length}
          </p>
          <p className="mt-1.5 text-xs text-muted">
            <span className="font-semibold text-emerald-700">{metrics.active.length} active</span>
            {" · "}
            {metrics.trial.length} trial · {metrics.suspended.length} suspended
          </p>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-teal/50 to-transparent" aria-hidden />
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Workspace Users</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-mist text-navy">
              <Users className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-[1.65rem] font-bold tabular-nums tracking-tight text-navy">
            {metrics.nonSuperUsers.length}
          </p>
          <p className="mt-1.5 text-xs text-muted">
            Avg {(metrics.nonSuperUsers.length / Math.max(metrics.orgs.length, 1)).toFixed(1)} seats per tenant
          </p>
        </Card>

        <Card className="relative overflow-hidden">
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 h-0.5",
              metrics.highPriority.length > 0 ? "bg-rose-500/80" : "bg-emerald-500/70",
            )}
            aria-hidden
          />
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Support Queue</p>
            <span
              className={cn(
                "grid h-8 w-8 place-items-center rounded-lg",
                metrics.highPriority.length > 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700",
              )}
            >
              {metrics.highPriority.length > 0 ? (
                <AlertTriangle className="h-4 w-4" aria-hidden />
              ) : (
                <Inbox className="h-4 w-4" aria-hidden />
              )}
            </span>
          </div>
          <p
            className={cn(
              "mt-2 font-display text-[1.65rem] font-bold tabular-nums tracking-tight",
              metrics.highPriority.length > 0 ? "text-rose-700" : "text-navy",
            )}
          >
            {metrics.openTickets.length}
          </p>
          <p className="mt-1.5 text-xs text-muted">
            {metrics.highPriority.length} high priority ·{" "}
            <Link href="/admin/tickets" className="font-semibold text-teal hover:underline">
              Open inbox
            </Link>
          </p>
        </Card>
      </div>

      {/* Charts Row: Revenue Trajectory + Plan Mix */}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-navy">Revenue trajectory</h2>
              <p className="text-xs text-muted">Hover any month to inspect platform performance</p>
            </div>
            <div className="inline-flex rounded-xl border border-line bg-mist/60 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTrendMode("mrr")}
                className={cn(
                  "rounded-lg px-3 py-1.5 transition",
                  trendMode === "mrr" ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy",
                )}
              >
                MRR
              </button>
              <button
                type="button"
                onClick={() => setTrendMode("collections")}
                className={cn(
                  "rounded-lg px-3 py-1.5 transition",
                  trendMode === "collections" ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy",
                )}
              >
                Collections
              </button>
            </div>
          </div>
          <RevenueAreaChart series={metrics.trend} mode={trendMode} />
        </Card>

        <Card className="flex flex-col justify-between">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-navy">Plan distribution</h2>
              <p className="text-xs text-muted">Tenants & active MRR by tier</p>
            </div>
            <Link
              href="/admin/subscriptions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:text-teal-deep"
            >
              Plans
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
          <PlanMixDonut segments={metrics.planSegments} totalOrgs={metrics.orgs.length} />
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line/80 pt-3.5 text-center">
            <div className="rounded-xl bg-mist/60 px-2 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Active</p>
              <p className="mt-0.5 font-display text-sm font-bold text-emerald-700">{metrics.active.length}</p>
            </div>
            <div className="rounded-xl bg-mist/60 px-2 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Trial</p>
              <p className="mt-0.5 font-display text-sm font-bold text-sky-700">{metrics.trial.length}</p>
            </div>
            <div className="rounded-xl bg-mist/60 px-2 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Suspended</p>
              <p className="mt-0.5 font-display text-sm font-bold text-rose-700">{metrics.suspended.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Operations Row: Priority Tickets + Audit Feed */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-line/80 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-display text-base font-bold text-navy sm:text-lg">Priority support queue</h2>
              <p className="text-xs text-muted">Open tickets ordered by urgency</p>
            </div>
            <Link href="/admin/tickets" className="text-xs font-semibold text-teal hover:text-teal-deep">
              View all ({metrics.openTickets.length})
            </Link>
          </div>
          {metrics.openTickets.length ? (
            <ul className="divide-y divide-line/70">
              {[...metrics.openTickets]
                .sort((a, b) => (a.priority === "high" ? -1 : b.priority === "high" ? 1 : 0))
                .slice(0, 5)
                .map((ticket) => {
                  const org = state.organizations.find((item) => item.id === ticket.organizationId);
                  return (
                    <li key={ticket.id}>
                      <Link
                        href="/admin/tickets"
                        className="group flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-mist/60 sm:px-5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={cn(
                              "h-2.5 w-2.5 shrink-0 rounded-full",
                              PRIORITY_DOT[ticket.priority] ?? "bg-slate-400",
                            )}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-navy transition group-hover:text-teal">
                              {ticket.subject}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {org?.name ?? ticket.organizationId} · {ticket.requester}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge value={ticket.priority} />
                          <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden />
                        </div>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-muted">All support tickets are resolved.</p>
          )}
        </Card>

        <Card className="flex flex-col overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-line/80 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-display text-base font-bold text-navy sm:text-lg">Platform activity</h2>
              <p className="text-xs text-muted">Latest administrative & tenant events</p>
            </div>
            <Link href="/admin/audit" className="text-xs font-semibold text-teal hover:text-teal-deep">
              Audit log
            </Link>
          </div>
          {metrics.recentAudit.length ? (
            <ul className="divide-y divide-line/70">
              {metrics.recentAudit.slice(0, 5).map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                  <div className="min-w-0">
                    <p className="font-semibold text-navy">{entry.action}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {entry.actor} · {entry.detail}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium tabular-nums text-slate-400">
                    {formatWhen(entry.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-muted">No recent platform events.</p>
          )}
        </Card>
      </div>

      {/* Filterable Tenant Directory */}
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-mist text-teal">
              <Layers className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-navy">Tenant directory</h2>
              <p className="text-xs text-muted">Click any company to inspect usage, plan, and seats</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                value={orgQuery}
                onChange={(event) => setOrgQuery(event.target.value)}
                placeholder="Filter companies…"
                className="h-9 w-48 rounded-xl border border-line bg-mist/40 pl-8 pr-3 text-xs text-ink outline-none transition focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/12"
              />
            </div>
            <div className="inline-flex rounded-xl border border-line bg-mist/50 p-0.5 text-xs font-semibold">
              {(["all", "active", "trial", "suspended"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrgFilter(status)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 capitalize transition",
                    orgFilter === status ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy",
                  )}
                >
                  {status}
                </button>
              ))}
            </div>
            <Link
              href="/admin/organizations"
              className="ml-1 text-xs font-semibold text-teal hover:text-teal-deep"
            >
              All ({metrics.orgs.length})
            </Link>
          </div>
        </div>

        {filteredOrgs.length ? (
          <ul className="divide-y divide-line/70">
            {filteredOrgs.map((org) => {
              const price = org.status === "active" ? planPrice(state, org.plan) : 0;
              const seats = metrics.userCountByOrg.get(org.id) ?? 0;
              const planBadge = PLAN_COLORS[org.plan]?.badge ?? PLAN_COLORS.Trial.badge;
              return (
                <li key={org.id}>
                  <Link
                    href={`/admin/organizations/${org.id}`}
                    className="group flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-mist/50 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy/8 font-display text-xs font-bold text-navy transition group-hover:bg-teal group-hover:text-white">
                        {org.logoInitials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy transition group-hover:text-teal">
                          {org.name}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {org.industry || "Workspace"} · {seats} {seats === 1 ? "seat" : "seats"}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="hidden text-right text-xs font-semibold tabular-nums text-navy sm:block">
                        {price > 0 ? `${inr(price)}/mo` : "—"}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
                          planBadge,
                        )}
                      >
                        {org.plan}
                      </span>
                      <StatusBadge value={org.status} />
                      <ChevronRight
                        className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal"
                        aria-hidden
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted">No companies match this filter.</p>
        )}
      </Card>
    </Page>
  );
}
