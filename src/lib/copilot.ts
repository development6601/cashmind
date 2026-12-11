import {
  clientName,
  getDemoToday,
  getPriorMonth,
  invoiceTotals,
  monthLongLabel,
  type WorkspaceData,
} from "@/lib/finance";
import { formatDate, inr } from "@/lib/format";

export function answerQuestion(question: string, data: WorkspaceData) {
  const q = question.toLowerCase();
  const { metrics, invoices, clients } = data;
  const currentMonth = monthLongLabel(getDemoToday().slice(0, 7));
  const priorMonth = monthLongLabel(getPriorMonth());

  const named = (invoiceId: string, clientId: string, status: string) => {
    const invoice = invoices.find((item) => item.id === invoiceId);
    if (!invoice) return "";
    return `${invoice.number} · ${clientName(clients, clientId)} · ${inr(invoiceTotals(invoice).balance)} · ${status}`;
  };

  if (/overdue|owe|who owes|unpaid|collect/.test(q)) {
    const rows = invoices.filter((invoice) => ["overdue", "partial", "sent"].includes(invoice.status));
    if (!rows.length) return "Nothing is waiting on a client right now.";
    const lines = rows
      .map((invoice) => named(invoice.id, invoice.clientId, invoice.status))
      .join("\n");
    return `Open receivables are ${inr(metrics.outstanding)}. Overdue is ${inr(metrics.overdueAmount)}.\n${lines}`;
  }

  if (/runway|cash|bank|balance/.test(q)) {
    const runway =
      metrics.runwayMonths === null
        ? "Runway is not meaningful yet because last month had no spend."
        : `At ${priorMonth}'s spend, cash covers about ${metrics.runwayMonths.toFixed(1)} months.`;
    return `Cash across accounts is ${inr(metrics.cash)}. ${runway} ${currentMonth} money in is ${inr(metrics.inflow)} and money out is ${inr(metrics.outflow)}.`;
  }

  if (/mrr|arr|revenue|retainer/.test(q)) {
    return `Monthly retainers add up to ${inr(metrics.mrr)} MRR, about ${inr(metrics.arr)} ARR. ${currentMonth} collections booked so far are ${inr(metrics.inflow)}.`;
  }

  if (/expense|spend|payroll|budget/.test(q)) {
    return `${currentMonth} spend booked in the ledger is ${inr(metrics.outflow)}. Last full month's operating spend was ${inr(metrics.burn)}. Payroll is the largest line.`;
  }

  if (/health|score|risk/.test(q)) {
    const warning = metrics.warnings[0] ?? "No active warnings.";
    return `Health is ${metrics.healthScore} (${metrics.healthLabel}). ${warning}`;
  }

  if (/forecast|next/.test(q)) {
    const next = data.forecasts[0];
    if (!next) return "There is no forecast saved for this workspace yet.";
    return `${next.month} is projected at ${inr(next.cashIn)} in and ${inr(next.cashOut)} out. Collecting the overdue balance would lift the near months more than a new invoice would.`;
  }

  const warning = metrics.warnings.slice(0, 2).join(" ");
  return `Here is the workspace as of ${formatDate(getDemoToday())}. Cash ${inr(metrics.cash)}. Outstanding ${inr(metrics.outstanding)}. Health ${metrics.healthScore} (${metrics.healthLabel}). ${warning}`;
}
