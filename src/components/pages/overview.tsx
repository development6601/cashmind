"use client";

import { Bars, Card, Money, Page, PageLoadingSkeleton, ScoreRing, Stat, StatusBadge } from "@/components/app/ui";
import {
  clientName,
  daysPastDue,
  getDemoToday,
  getPriorMonth,
  invoiceTotals,
  monthShortLabel,
  monthlyFlow,
} from "@/lib/finance";
import { formatDate, inr } from "@/lib/format";
import { roleHint } from "@/lib/permissions";
import { usePageReady } from "@/lib/use-page-ready";
import { useWorkspace } from "@/lib/use-workspace";
import { AlarmClock, ChevronRight, FileWarning } from "lucide-react";
import Link from "next/link";

export function DashboardPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Dashboard" variant="dashboard" />;
  if (!ws.session || !ws.org) return null;
  const flow = monthlyFlow(ws.transactions);
  const recent = ws.transactions.slice(0, 6);
  const overdue = ws.invoices
    .filter((invoice) => invoice.status === "overdue")
    .map((invoice) => ({
      invoice,
      balance: invoiceTotals(invoice).balance,
      late: Math.max(0, daysPastDue(invoice.dueDate)),
      client: clientName(ws.clients, invoice.clientId),
    }))
    .sort((a, b) => b.late - a.late || b.balance - a.balance);
  const overdueTotal = overdue.reduce((sum, row) => sum + row.balance, 0);
  const cashInHand = ws.accounts
    .filter((account) => account.kind === "cash")
    .reduce((sum, account) => sum + account.balance, 0);
  const bankTotal = ws.metrics.cash - cashInHand;
  const runway = ws.metrics.runwayMonths === null ? "—" : `${ws.metrics.runwayMonths.toFixed(1)} months`;

  return (
    <Page
      eyebrow={ws.org.name}
      title="Dashboard"
      description={roleHint(ws.session.role)}
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Cash"
          value={inr(ws.metrics.cash)}
          hint={`Banks ${inr(bankTotal)} · Cash in hand ${inr(cashInHand)}`}
        />
        <Stat label={`Money in · ${flow.at(-1)?.label ?? monthShortLabel(getDemoToday().slice(0, 7))}`} value={inr(ws.metrics.inflow)} tone="good" />
        <Stat label={`Money out · ${flow.at(-1)?.label ?? monthShortLabel(getDemoToday().slice(0, 7))}`} value={inr(ws.metrics.outflow)} tone={ws.metrics.outflow > ws.metrics.inflow ? "bad" : "default"} />
        <Stat label="Outstanding" value={inr(ws.metrics.outstanding)} hint={`${ws.metrics.overdueCount} overdue`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <Card>
          <h2 className="font-display text-lg font-bold text-navy">Cash in and out</h2>
          <div className="mt-4">
            <Bars rows={flow.map((row) => ({ label: row.label, primary: row.income, secondary: row.expense }))} primaryLabel="In" secondaryLabel="Out" />
          </div>
        </Card>
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-navy">Financial health</h2>
            <span className="rounded-md bg-mist px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
              {formatDate(getDemoToday())}
            </span>
          </div>
          <div className="flex justify-center py-1">
            <ScoreRing score={ws.metrics.healthScore} label={ws.metrics.healthLabel} />
          </div>
          <div className="grid grid-cols-2 gap-2.5 border-y border-line/80 py-3">
            <div className="rounded-xl bg-mist/70 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Runway</p>
              <p className="mt-1 font-display text-sm font-bold text-navy tabular-nums">{runway}</p>
            </div>
            <div className="rounded-xl bg-mist/70 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                {monthShortLabel(getPriorMonth())} burn
              </p>
              <p className="mt-1 font-display text-sm font-bold text-navy tabular-nums">{inr(ws.metrics.burn)}</p>
            </div>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600">
            {(ws.metrics.warnings.length
              ? ws.metrics.warnings.slice(0, 3)
              : ["Nothing urgent. The books look steady."]
            ).map((warning) => (
              <li key={warning} className="rounded-lg bg-mist/60 px-2.5 py-1.5 leading-relaxed">
                {warning}
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-bold text-navy">Recent transactions</h2>
          <ul className="mt-3 divide-y divide-line">
            {recent.map((transaction) => (
              <li key={transaction.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <Link href={`/app/transactions/${transaction.id}`} className="font-semibold text-navy hover:text-teal">
                    {transaction.description}
                  </Link>
                  <p className="text-xs text-slate-500">{transaction.date}</p>
                </div>
                <Money amount={transaction.amount} type={transaction.type} />
              </li>
            ))}
          </ul>
        </Card>
        <Card className="flex flex-col overflow-hidden p-0">
          <div className="flex items-start justify-between gap-3 border-b border-line/80 bg-[linear-gradient(180deg,#fff8f8_0%,#ffffff_72%)] px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-rose-100">
                  <AlarmClock className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-navy">Needs collection</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    {overdue.length
                      ? `${overdue.length} overdue · ${inr(overdueTotal)} waiting`
                      : "Nothing overdue right now"}
                  </p>
                </div>
              </div>
            </div>
            <Link
              href="/app/overdue"
              className="shrink-0 rounded-lg px-2 py-1 text-sm font-semibold text-teal transition hover:bg-teal/10"
            >
              View all
            </Link>
          </div>

          {overdue.length ? (
            <ul className="max-h-[22rem] divide-y divide-line/70 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
              {overdue.map(({ invoice, balance, late, client }) => (
                <li key={invoice.id}>
                  <Link
                    href={`/app/invoices/${invoice.id}`}
                    className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-rose-50/70 sm:px-5"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-rose-700 ring-1 ring-line transition group-hover:bg-white group-hover:ring-rose-200">
                      <FileWarning className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold text-navy transition group-hover:text-teal">
                          {invoice.number}
                        </span>
                        <StatusBadge value={invoice.status} />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {client}
                        <span className="mx-1.5 text-line">·</span>
                        {late} day{late === 1 ? "" : "s"} late
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-right font-display text-sm font-bold tabular-nums text-rose-700">
                        {inr(balance)}
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal"
                        aria-hidden
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-10 text-center">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-mist text-teal">
                <AlarmClock className="h-4 w-4" aria-hidden />
              </span>
              <p className="text-sm font-semibold text-navy">All clear</p>
              <p className="text-xs text-muted">No overdue invoices in this workspace.</p>
            </div>
          )}
        </Card>
      </div>
    </Page>
  );
}

export function HealthPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Financial health" variant="health" />;
  if (!ws.session || !ws.org) return null;
  const runway = ws.metrics.runwayMonths === null ? "—" : `${ws.metrics.runwayMonths.toFixed(1)} months`;

  return (
    <Page
      eyebrow="Overview"
      title="Financial health"
      description="Score, runway, and the warnings that move when invoices get paid."
    >
      <div className="grid gap-4 lg:grid-cols-[296px_1fr]">
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Health score</p>
            <span className="rounded-md bg-mist px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
              {formatDate(getDemoToday())}
            </span>
          </div>
          <div className="flex justify-center py-1">
            <ScoreRing score={ws.metrics.healthScore} label={ws.metrics.healthLabel} />
          </div>
          <p className="border-t border-line/80 pt-3 text-xs leading-relaxed text-slate-500">
            Paying an overdue invoice lifts this score.
          </p>
        </Card>
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat label="Cash" value={inr(ws.metrics.cash)} />
          <Stat label={`${monthShortLabel(getPriorMonth())} burn`} value={inr(ws.metrics.burn)} hint="Used for runway" />
          <Stat label="Runway" value={runway} />
          <Stat label="Overdue" value={inr(ws.metrics.overdueAmount)} tone={ws.metrics.overdueCount ? "bad" : "good"} />
        </div>
      </div>
      <Card>
        <h2 className="font-display text-lg font-bold text-navy">Warnings</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          {(ws.metrics.warnings.length ? ws.metrics.warnings : ["Nothing urgent. The books look steady."]).map((warning) => (
            <li key={warning} className="rounded-xl bg-mist px-3 py-2">{warning}</li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
