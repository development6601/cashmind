"use client";

import { Card, Page, PageLoadingSkeleton, StatusBadge } from "@/components/app/ui";
import { useDemoState } from "@/lib/demo-store";
import { inr } from "@/lib/format";
import { usePageReady } from "@/lib/use-page-ready";
import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Layers,
  Percent,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type DemoState = ReturnType<typeof useDemoState>;
type RangeMode = "6m" | "12m";
type PlanFilter = "all" | "Scale" | "Growth" | "Starter";

const PLAN_STYLE: Record<string, { bar: string; badge: string; dot: string }> = {
  Scale: { bar: "bg-navy", badge: "bg-navy/10 text-navy ring-navy/15", dot: "bg-navy" },
  Growth: { bar: "bg-teal", badge: "bg-teal/10 text-teal-deep ring-teal/20", dot: "bg-teal" },
  Starter: { bar: "bg-teal-soft", badge: "bg-sky-50 text-sky-800 ring-sky-200", dot: "bg-teal-soft" },
  Trial: { bar: "bg-slate-300", badge: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-400" },
};

function planPrice(state: DemoState, name: string) {
  if (name === "Trial") return 0;
  return state.plans.find((plan) => plan.name === name)?.price ?? 0;
}

function buildMonthlySeries(activeMrr: number, activeCount: number, range: RangeMode) {
  const allMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mrrFactors = [0.54, 0.58, 0.63, 0.67, 0.71, 0.74, 0.78, 0.82, 0.87, 0.91, 0.96, 1];
  const collectedFactors = [0.91, 0.93, 0.89, 0.95, 0.92, 0.94, 0.93, 0.96, 0.92, 0.95, 0.97, 0.96];

  const start = range === "6m" ? 6 : 0;
  return allMonths.slice(start).map((label, idx) => {
    const i = start + idx;
    const mrr = Math.round(activeMrr * mrrFactors[i]);
    const collected = Math.round(mrr * collectedFactors[i]);
    const tenants = Math.max(1, Math.round(activeCount * (0.62 + 0.38 * mrrFactors[i])));
    return { label, mrr, collected, tenants };
  });
}

function RevenueComparisonChart({
  series,
}: {
  series: { label: string; mrr: number; collected: number; tenants: number }[];
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 760;
  const height = 240;
  const padX = 28;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(...series.map((s) => Math.max(s.mrr, s.collected)), 1);
  const activeIndex = hovered ?? series.length - 1;
  const active = series[activeIndex];
  const slotW = chartW / Math.max(series.length, 1);
  const barW = Math.min(20, Math.max(10, slotW * 0.28));

  const linePoints = series.map((item, index) => {
    const x = padX + slotW * index + slotW / 2;
    const y = padTop + chartH - (item.mrr / maxVal) * chartH;
    return { x, y, ...item };
  });

  const linePath = linePoints
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted">
            {active?.label} 2026 · {active?.tenants ?? 0} active paying tenants
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-4">
            <span className="font-display text-2xl font-bold tabular-nums text-navy">
              {inr(active?.mrr ?? 0)}
              <span className="ml-1.5 font-sans text-xs font-medium text-muted">MRR</span>
            </span>
            <span className="font-display text-lg font-bold tabular-nums text-teal-deep">
              {inr(active?.collected ?? 0)}
              <span className="ml-1.5 font-sans text-xs font-medium text-muted">Collected</span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-navy" />
            MRR trend
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-teal/75" />
            Collected
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[225px] w-full select-none overflow-visible"
          role="img"
          aria-label="Monthly MRR and collected revenue"
        >
          {[0, 0.33, 0.66, 1].map((step) => {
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

          {linePoints.map((pt, index) => {
            const isActive = index === activeIndex;
            const colH = (pt.collected / maxVal) * chartH;
            const colY = padTop + chartH - colH;
            return (
              <g
                key={pt.label}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
              >
                <rect
                  x={padX + slotW * index}
                  y={padTop}
                  width={slotW}
                  height={chartH + padBottom}
                  fill="transparent"
                />
                <rect
                  x={pt.x - barW / 2}
                  y={colY}
                  width={barW}
                  height={Math.max(colH, 2)}
                  rx={5}
                  fill={isActive ? "#1f8a96" : "#8ecdd6"}
                  fillOpacity={isActive ? 0.95 : 0.65}
                />
                <text
                  x={pt.x}
                  y={height - 10}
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

          {linePath ? (
            <path
              d={linePath}
              fill="none"
              stroke="#0f2c44"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {linePoints.map((pt, index) => {
            const isActive = index === activeIndex;
            return (
              <g key={`${pt.label}-dot`} className="pointer-events-none">
                {isActive ? <circle cx={pt.x} cy={pt.y} r="8" fill="#0f2c44" fillOpacity="0.14" /> : null}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 4.5 : 3}
                  fill="#ffffff"
                  stroke="#0f2c44"
                  strokeWidth={isActive ? 2.5 : 2}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function AdminAnalyticsView() {
  const state = useDemoState();
  const ready = usePageReady(2000, "admin-analytics");
  const [range, setRange] = useState<RangeMode>("6m");
  const [planFilter, setPlanFilter] = useState<PlanFilter>("all");

  const data = useMemo(() => {
    const orgs = state.organizations;
    const activeOrgs = orgs.filter((org) => org.status === "active");
    const payingOrgs = activeOrgs.filter((org) => planPrice(state, org.plan) > 0);
    const trialOrgs = orgs.filter((org) => org.status === "trial");
    const suspendedOrgs = orgs.filter((org) => org.status === "suspended");

    const mrr = activeOrgs.reduce((sum, org) => sum + planPrice(state, org.plan), 0);
    const arr = mrr * 12;
    const arpa = payingOrgs.length ? Math.round(mrr / payingOrgs.length) : 0;

    const totalPayments = state.platformPayments.length;
    const paidPayments = state.platformPayments.filter((p) => p.status === "paid");
    const totalCollected = paidPayments.reduce((sum, p) => sum + p.amount, 0);
    const collectionRate = totalPayments ? Math.round((paidPayments.length / totalPayments) * 100) : 100;

    const conversionDenom = payingOrgs.length + trialOrgs.length;
    const conversionRate = conversionDenom ? Math.round((payingOrgs.length / conversionDenom) * 100) : 0;

    const seatsByOrg = new Map<string, number>();
    for (const user of state.users) {
      if (user.role === "Super Admin") continue;
      seatsByOrg.set(user.organizationId, (seatsByOrg.get(user.organizationId) ?? 0) + 1);
    }

    const planTiers = ["Scale", "Growth", "Starter", "Trial"].map((name) => {
      const tierOrgs = activeOrgs.filter((org) => org.plan === name);
      const tierMrr = tierOrgs.reduce((sum, org) => sum + planPrice(state, org.plan), 0);
      const share = mrr > 0 ? Math.round((tierMrr / mrr) * 100) : 0;
      return { name, count: tierOrgs.length, mrr: tierMrr, share };
    });

    const industryMap = new Map<string, { mrr: number; count: number }>();
    for (const org of activeOrgs) {
      const key = org.industry?.trim() || "General";
      const cur = industryMap.get(key) ?? { mrr: 0, count: 0 };
      cur.mrr += planPrice(state, org.plan);
      cur.count += 1;
      industryMap.set(key, cur);
    }
    const industries = [...industryMap.entries()]
      .map(([name, info]) => ({
        name,
        mrr: info.mrr,
        count: info.count,
        share: mrr > 0 ? Math.round((info.mrr / mrr) * 100) : 0,
      }))
      .sort((a, b) => b.mrr - a.mrr)
      .slice(0, 6);

    const rankedTenants = activeOrgs
      .map((org) => ({
        org,
        mrr: planPrice(state, org.plan),
        seats: seatsByOrg.get(org.id) ?? 0,
      }))
      .sort((a, b) => b.mrr - a.mrr || b.seats - a.seats);

    return {
      mrr,
      arr,
      arpa,
      payingCount: payingOrgs.length,
      trialCount: trialOrgs.length,
      suspendedCount: suspendedOrgs.length,
      totalCollected,
      collectionRate,
      conversionRate,
      planTiers,
      industries,
      rankedTenants,
      series: buildMonthlySeries(mrr, payingOrgs.length, range),
    };
  }, [state, range]);

  const visibleTenants = useMemo(() => {
    if (planFilter === "all") return data.rankedTenants.slice(0, 10);
    return data.rankedTenants.filter((row) => row.org.plan === planFilter).slice(0, 10);
  }, [data.rankedTenants, planFilter]);

  if (!ready) return <PageLoadingSkeleton title="Analytics" variant="bars" />;

  const topTenantMrr = Math.max(data.rankedTenants[0]?.mrr ?? 1, 1);

  return (
    <Page
      eyebrow="Platform"
      title="Analytics"
      description="Recurring revenue velocity, plan tier contribution, and tenant cohort performance."
      actions={
        <Link
          href="/admin/billing"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-navy transition hover:bg-mist"
        >
          Billing ledger
          <ArrowUpRight className="h-4 w-4 text-teal" aria-hidden />
        </Link>
      }
    >
      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-teal to-teal-soft" aria-hidden />
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Active MRR</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal/10 text-teal">
              <TrendingUp className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-[1.65rem] font-bold tabular-nums tracking-tight text-navy">
            {inr(data.mrr)}
          </p>
          <p className="mt-1.5 text-xs text-muted">ARR run-rate {inr(data.arr)}</p>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-navy/60 to-transparent" aria-hidden />
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">ARPA</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy/8 text-navy">
              <CreditCard className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-[1.65rem] font-bold tabular-nums tracking-tight text-navy">
            {inr(data.arpa)}
          </p>
          <p className="mt-1.5 text-xs text-muted">Across {data.payingCount} paying tenants</p>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-emerald-500/70" aria-hidden />
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Collection Rate</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-[1.65rem] font-bold tabular-nums tracking-tight text-emerald-700">
            {data.collectionRate}%
          </p>
          <p className="mt-1.5 text-xs text-muted">{inr(data.totalCollected)} settled to date</p>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-teal/50 to-transparent" aria-hidden />
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Paid Conversion</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-mist text-navy">
              <Percent className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-[1.65rem] font-bold tabular-nums tracking-tight text-navy">
            {data.conversionRate}%
          </p>
          <p className="mt-1.5 text-xs text-muted">
            {data.trialCount} in trial · {data.suspendedCount} suspended
          </p>
        </Card>
      </div>

      {/* Primary Revenue & Collections Chart */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">MRR vs collected revenue</h2>
            <p className="text-xs text-muted">Hover any month to inspect recurring run-rate and settled billings</p>
          </div>
          <div className="inline-flex rounded-xl border border-line bg-mist/60 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRange("6m")}
              className={cn(
                "rounded-lg px-3 py-1.5 transition",
                range === "6m" ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy",
              )}
            >
              Last 6M
            </button>
            <button
              type="button"
              onClick={() => setRange("12m")}
              className={cn(
                "rounded-lg px-3 py-1.5 transition",
                range === "12m" ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy",
              )}
            >
              12M
            </button>
          </div>
        </div>
        <RevenueComparisonChart series={data.series} />
      </Card>

      {/* Plan Tier & Industry Breakdown */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-mist text-teal">
                <Layers className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-navy sm:text-lg">Revenue by plan tier</h2>
                <p className="text-xs text-muted">Active MRR share across subscription plans</p>
              </div>
            </div>
            <Link href="/admin/subscriptions" className="text-xs font-semibold text-teal hover:text-teal-deep">
              Manage plans
            </Link>
          </div>

          <div className="space-y-3.5">
            {data.planTiers.map((tier) => {
              const style = PLAN_STYLE[tier.name] ?? PLAN_STYLE.Trial;
              return (
                <div key={tier.name} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className={cn("h-2.5 w-2.5 rounded-full", style.dot)} />
                      <span className="font-semibold text-navy">{tier.name}</span>
                      <span className="text-xs text-muted">
                        {tier.count} {tier.count === 1 ? "tenant" : "tenants"}
                      </span>
                    </div>
                    <div className="tabular-nums">
                      <span className="font-semibold text-navy">{inr(tier.mrr)}</span>
                      <span className="ml-2 text-xs text-muted">{tier.share}%</span>
                    </div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-mist">
                    <div
                      className={cn("h-full rounded-full transition-all duration-300", style.bar)}
                      style={{ width: `${Math.max(tier.share, tier.mrr > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-mist text-teal">
                <Building2 className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-navy sm:text-lg">Revenue by industry</h2>
                <p className="text-xs text-muted">Top verticals contributing to active MRR</p>
              </div>
            </div>
          </div>

          <div className="space-y-3.5">
            {data.industries.map((ind) => (
              <div key={ind.name} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <span className="truncate font-semibold text-navy">{ind.name}</span>
                    <span className="ml-2 text-xs text-muted">
                      {ind.count} {ind.count === 1 ? "org" : "orgs"}
                    </span>
                  </div>
                  <div className="shrink-0 tabular-nums">
                    <span className="font-semibold text-navy">{inr(ind.mrr)}</span>
                    <span className="ml-2 text-xs text-muted">{ind.share}%</span>
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-mist">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal to-navy transition-all duration-300"
                    style={{ width: `${Math.max(ind.share, ind.mrr > 0 ? 5 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Top Revenue Tenants Leaderboard */}
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-4 py-4 sm:px-5">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">Top revenue tenants</h2>
            <p className="text-xs text-muted">Ranked by monthly subscription value</p>
          </div>
          <div className="inline-flex rounded-xl border border-line bg-mist/50 p-0.5 text-xs font-semibold">
            {(["all", "Scale", "Growth", "Starter"] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setPlanFilter(tier)}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition",
                  planFilter === tier ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy",
                )}
              >
                {tier === "all" ? "All tiers" : tier}
              </button>
            ))}
          </div>
        </div>

        {visibleTenants.length ? (
          <ul className="divide-y divide-line/70">
            {visibleTenants.map(({ org, mrr, seats }) => {
              const barPct = Math.round((mrr / topTenantMrr) * 100);
              const badge = PLAN_STYLE[org.plan]?.badge ?? PLAN_STYLE.Trial.badge;
              return (
                <li key={org.id}>
                  <Link
                    href={`/admin/organizations/${org.id}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition hover:bg-mist/50 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:px-5"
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

                    <div className="hidden items-center gap-3 sm:flex">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-mist">
                        <div
                          className="h-full rounded-full bg-teal transition-all duration-300"
                          style={{ width: `${Math.max(barPct, mrr > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                      <span className={cn("inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", badge)}>
                        {org.plan}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-display text-sm font-bold tabular-nums text-navy">
                        {inr(mrr)}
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
          <p className="px-5 py-8 text-center text-sm text-muted">No active tenants in this tier.</p>
        )}
      </Card>
    </Page>
  );
}
