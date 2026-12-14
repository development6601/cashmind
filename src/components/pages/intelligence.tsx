"use client";

import { Bars, Card, Field, ListToolbar, Page, PageLoadingSkeleton, Pagination, ScoreRing, Stat, StatusBadge, fieldClass, inputClass } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { addCopilotExchange, deleteCopilotMessage, dismissAnomaly, generateReport } from "@/lib/actions";
import { answerQuestion } from "@/lib/copilot";
import { clientName, getDemoMonth, getDemoToday, invoiceTotals, monthLongLabel } from "@/lib/finance";
import { inr } from "@/lib/format";
import { filterOptionsFromValues, useListQuery } from "@/lib/use-list-query";
import { usePageReady } from "@/lib/use-page-ready";
import { useWorkspace } from "@/lib/use-workspace";
import { type FieldErrors, validateCopilotQuestion, validateReportPrompt } from "@/lib/validation";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

const prompts = [
  "Who owes us money?",
  "What is our cash runway?",
  "How is revenue looking?",
  "Summarise financial health",
];

export function CopilotPage() {
  const ws = useWorkspace();
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const session = ws.session;
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Finance copilot" variant="chat" />;
  if (!session || !ws.org) return null;
  const messages = ws.state.copilotMessages.filter(
    (message) => message.userId === session.id && message.organizationId === ws.orgId,
  );

  function ask(value: string, fromPrompt = false) {
    const nextErrors = fromPrompt ? {} : validateCopilotQuestion(value);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const question = value.trim();
    if (!question) return;
    addCopilotExchange(question, answerQuestion(question, ws));
    setText("");
    setErrors({});
  }

  return (
    <Page eyebrow="Intelligence" title="Finance copilot" description="Ask questions against this workspace's books. Answers stay grounded in your live ledger data.">
      <div className="flex flex-wrap gap-2">
        {prompts.map((prompt) => (
          <button key={prompt} className="rounded-full bg-white px-3 py-1 text-sm text-navy ring-1 ring-line" onClick={() => ask(prompt, true)}>
            {prompt}
          </button>
        ))}
      </div>
      <Card className="min-h-72 space-y-3">
        {messages.length ? messages.map((message) => (
          <div
            key={message.id}
            className={
              message.role === "user"
                ? "group relative ml-auto max-w-xl rounded-2xl bg-navy px-3 py-2 pr-9 text-sm text-white"
                : "group relative max-w-xl whitespace-pre-wrap rounded-2xl bg-mist px-3 py-2 pr-9 text-sm text-ink"
            }
          >
            {message.text}
            <button
              type="button"
              onClick={() => deleteCopilotMessage(message.id)}
              className={
                message.role === "user"
                  ? "absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-lg text-white/55 opacity-0 transition hover:bg-white/15 hover:text-white group-hover:opacity-100 focus-visible:opacity-100"
                  : "absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 opacity-0 transition hover:bg-white hover:text-rose-600 group-hover:opacity-100 focus-visible:opacity-100"
              }
              aria-label="Delete message"
              title="Delete message"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )) : <p className="text-sm text-slate-500">Ask about cash, overdue invoices, revenue, or health.</p>}
      </Card>
      <form
        className="space-y-1"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          ask(text);
        }}
      >
        <div className="flex gap-2">
          <input
            className={inputClass(errors.text)}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              if (errors.text) setErrors({});
            }}
            placeholder="Ask about this workspace"
            aria-invalid={Boolean(errors.text)}
          />
          <Button type="submit">Ask</Button>
        </div>
        {errors.text ? <p className="text-xs text-rose-600">{errors.text}</p> : null}
      </form>
    </Page>
  );
}

export function CollectionAssistantPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const queue = useMemo(
    () =>
      ws.invoices
        .filter((invoice) => ["overdue", "partial"].includes(invoice.status))
        .map((invoice) => ({
          invoice,
          days: Math.max(daysSafe(invoice.dueDate), 0),
          balance: invoiceTotals(invoice).balance,
        }))
        .sort((a, b) => b.balance * (b.days + 1) - a.balance * (a.days + 1)),
    [ws.invoices],
  );
  const list = useListQuery({
    rows: queue,
    searchKeys: [
      (item) => item.invoice.number,
      (item) => clientName(ws.clients, item.invoice.clientId),
      (item) => item.invoice.status,
    ],
  });
  if (!ready) return <PageLoadingSkeleton title="Collection assistant" variant="table" />;
  if (!ws.org) return null;

  return (
    <Page eyebrow="Intelligence" title="Collection assistant" description="Ranked by balance and how late the invoice is. Start at the top.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search invoice, client, or status"
        resultCount={list.total}
      />
      <div className="space-y-3">
        {list.visible.map((item, index) => (
          <Card key={item.invoice.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">Priority {(list.page - 1) * list.pageSize + index + 1}</p>
                <Link href={`/app/invoices/${item.invoice.id}`} className="font-display text-lg font-bold text-navy hover:text-teal">
                  {item.invoice.number} · {clientName(ws.clients, item.invoice.clientId)}
                </Link>
                <p className="text-sm text-slate-600">
                  {item.days > 0 ? `${item.days} days late. ` : "Partly paid. "}
                  {item.invoice.remindersSent} reminder{item.invoice.remindersSent === 1 ? "" : "s"} already sent.
                </p>
              </div>
              <p className="font-display text-xl font-bold text-navy">{inr(item.balance)}</p>
            </div>
          </Card>
        ))}
        {!list.total ? <Card><p className="text-sm text-slate-500">The queue is clear.</p></Card> : null}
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

function daysSafe(due: string) {
  const today = new Date(`${getDemoToday()}T00:00:00`);
  const date = new Date(`${due}T00:00:00`);
  return Math.floor((today.getTime() - date.getTime()) / 86_400_000);
}

export function AnalyzerPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Health analyzer" variant="health" />;
  if (!ws.org) return null;
  return (
    <Page eyebrow="Intelligence" title="Health analyzer" description="A written read of the same score the dashboard uses.">
      <Card className="flex flex-wrap items-center gap-6">
        <ScoreRing score={ws.metrics.healthScore} label={ws.metrics.healthLabel} />
        <div className="max-w-xl text-sm leading-relaxed text-slate-700">
          <p>
            {ws.org.name} is {ws.metrics.healthLabel.toLowerCase()} at {ws.metrics.healthScore}. Cash is {inr(ws.metrics.cash)}.
            {monthLongLabel(getDemoMonth())} has taken in {inr(ws.metrics.inflow)} and paid out {inr(ws.metrics.outflow)}.
          </p>
          <p className="mt-2">
            The fastest improvement is collections: {inr(ws.metrics.overdueAmount)} is already late. Recovering it moves the score without cutting payroll.
          </p>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Runway" value={ws.metrics.runwayMonths ? `${ws.metrics.runwayMonths.toFixed(1)} mo` : "—"} />
        <Stat label="MRR" value={inr(ws.metrics.mrr)} />
        <Stat label="Open warnings" value={String(ws.metrics.warnings.length)} />
      </div>
    </Page>
  );
}

export function ForecastPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Forecast" variant="bars" />;
  if (!ws.org) return null;
  return (
    <Page eyebrow="Intelligence" title="Forecast" description="A simple six-month view. It does not replace the ledger.">
      <Card>
        {ws.forecasts.length ? (
          <Bars
            rows={ws.forecasts.map((point) => ({ label: point.month, primary: point.cashIn, secondary: point.cashOut }))}
            primaryLabel="Projected in"
            secondaryLabel="Projected out"
          />
        ) : <p className="text-sm text-slate-500">No forecast for this workspace.</p>}
      </Card>
      <Card>
        <p className="text-sm leading-relaxed text-slate-700">
          Months stay tight when spend runs ahead of collections. A smaller cost base stays comfortable. Switching workspace changes this chart.
        </p>
      </Card>
    </Page>
  );
}

export function RiskPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.anomalies,
    searchKeys: ["title"],
    initialFilters: { severity: "all", status: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Risk and anomalies" variant="cards" />;
  if (!ws.org) return null;
  return (
    <Page eyebrow="Intelligence" title="Risk and anomalies" description="Unusual movements the books flagged. Dismiss keeps the decision after refresh.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search anomaly title"
        resultCount={list.total}
        filters={[
          {
            id: "severity",
            label: "Severity",
            options: filterOptionsFromValues(ws.anomalies.map((item) => item.severity)),
          },
          {
            id: "status",
            label: "Status",
            options: filterOptionsFromValues(ws.anomalies.map((item) => item.status)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <div className="space-y-3">
        {list.visible.map((item) => {
          const text = `${item.title} ${item.detail}`.toLowerCase();
          const target =
            text.includes("payment") || text.includes("settlement")
              ? { href: "/app/payments", label: "View payments" }
              : text.includes("collection") || text.includes("overdue") || text.includes("invoice")
                ? { href: "/app/overdue", label: "View overdue" }
                : text.includes("spend") || text.includes("expense") || text.includes("vendor")
                  ? { href: "/app/expenses", label: "View expenses" }
                  : { href: "/app/transactions", label: "View transactions" };
          return (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-navy">{item.title}</p>
                    <StatusBadge value={item.severity} />
                    <StatusBadge value={item.status} />
                  </div>
                  <p className="mt-1 max-w-2xl text-sm text-slate-600">{item.detail}</p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {inr(item.amount)} · {item.detectedAt}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={target.href}
                    className="inline-flex h-9 items-center rounded-xl border border-teal/30 bg-teal/5 px-3 text-xs font-semibold text-teal transition hover:bg-teal/10"
                  >
                    {target.label}
                  </Link>
                  {item.status === "open" && ws.allow("ai") ? (
                    <Button variant="outline" className="h-9 px-3 text-xs" onClick={() => dismissAnomaly(item.id)}>
                      Dismiss
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          );
        })}
        {!list.total ? <Card><p className="text-sm text-slate-500">No anomalies match.</p></Card> : null}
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

export function ReportGeneratorPage() {
  const ws = useWorkspace();
  const router = useRouter();
  const [type, setType] = useState("Profit & loss");
  const [prompt, setPrompt] = useState(`Board pack for ${monthLongLabel(getDemoMonth())}`);
  const [errors, setErrors] = useState<FieldErrors>({});
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Report generator" variant="form" />;
  if (!ws.org) return null;

  function build() {
    const nextErrors = validateReportPrompt(prompt);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const rows = type === "Cash flow"
      ? [
          { label: "Money in", amount: ws.metrics.inflow },
          { label: "Money out", amount: ws.metrics.outflow },
          { label: "Net", amount: ws.metrics.net },
        ]
      : type === "Collections"
        ? [
            { label: "Outstanding", amount: ws.metrics.outstanding },
            { label: "Overdue", amount: ws.metrics.overdueAmount },
          ]
        : [
            { label: "Money in", amount: ws.metrics.inflow },
            { label: "Money out", amount: ws.metrics.outflow },
            { label: "Net", amount: ws.metrics.net },
          ];
    const id = generateReport(type, prompt, rows, `${ws.org?.name ?? "Workspace"} snapshot from current books and billing data.`);
    if (id) router.push(`/app/reports/${id}`);
  }

  return (
    <Page eyebrow="Intelligence" title="Report generator" description="Builds a snapshot from the current numbers and files it under Reports.">
      <Card>
        <Field label="Type">
          <Select
            value={type}
            onChange={setType}
            options={["Profit & loss", "Cash flow", "Collections"]}
          />
        </Field>
        <div className="mt-3">
          <Field label="Prompt" error={errors.prompt}>
            <textarea
              className={`${errors.prompt ? inputClass(errors.prompt) : fieldClass} h-24 py-2`}
              value={prompt}
              onChange={(event) => {
                setPrompt(event.target.value);
                if (errors.prompt) setErrors({});
              }}
            />
          </Field>
        </div>
        <Button className="mt-4" onClick={build}>Generate report</Button>
      </Card>
    </Page>
  );
}
