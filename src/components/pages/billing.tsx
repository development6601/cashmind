"use client";

import { BackLink, Card, DataTable, DateInput, Field, FormSection, ListToolbar, Money, NumberInput, Page, PageLoadingSkeleton, Stat, StatusBadge, fieldClass, inputClass } from "@/components/app/ui";
import { ClientForm } from "@/components/forms/ClientForm";
import { PayCheckout } from "@/components/pay/PayCheckout";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";
import {
  archiveAutomationRule,
  archiveClient,
  archiveRecurring,
  createPaymentLink,
  markInvoiceSent,
  recordPartialPayment,
  revokePaymentLink,
  saveAutomationRule,
  saveClient,
  saveInvoice,
  saveRecurring,
  sendReminder,
  toggleAutomation,
  toggleRecurring,
  updateTemplate,
  voidInvoice,
} from "@/lib/actions";
import { useDemoState } from "@/lib/demo-store";
import { clientBalance, clientName, daysPastDue, getDemoToday, initialFormDate, invoiceTotals, lineAmount } from "@/lib/finance";
import { formatDate, inr } from "@/lib/format";
import { filterOptionsFromValues, useListQuery } from "@/lib/use-list-query";
import { usePageReady } from "@/lib/use-page-ready";
import { useWorkspace } from "@/lib/use-workspace";
import { type FieldErrors, validateInvoiceForm } from "@/lib/validation";
import type { Client, InvoiceLine } from "@/types/demo";
import { CheckCircle2, Phone, PhoneCall, PhoneMissed, Sparkles } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

function PartialPaymentForm({
  amount,
  method,
  accountId,
  accounts,
  balance,
  onAmountChange,
  onMethodChange,
  onAccountChange,
  onSubmit,
}: {
  amount: string;
  method: string;
  accountId: string;
  accounts: { id: string; name: string; institution: string; kind: string }[];
  balance: number;
  onAmountChange: (value: string) => void;
  onMethodChange: (value: string) => void;
  onAccountChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_140px_1fr_auto] sm:items-end">
      <Field label={`Amount (balance ${inr(balance)})`}>
        <NumberInput
          className={inputClass()}
          min={0}
          max={balance}
          value={amount}
          placeholder={String(balance)}
          onChange={(value) => onAmountChange(String(value))}
        />
      </Field>
      <Field label="Method">
        <Select value={method} onChange={onMethodChange} options={["UPI", "Card", "Netbanking", "Bank transfer", "Cash"]} />
      </Field>
      <Field label="Deposit to">
        <Select
          value={accountId}
          onChange={onAccountChange}
          options={accounts.map((a) => ({ value: a.id, label: `${a.name} · ${a.institution}` }))}
        />
      </Field>
      <Button type="button" onClick={onSubmit}>Record payment</Button>
    </div>
  );
}

export function ClientsPage() {
  const ws = useWorkspace();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.clients,
    searchKeys: ["name", "city", "email", "phone"],
    initialFilters: { city: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Clients" variant="table" />;
  if (!ws.org) return null;
  return (
    <Page
      eyebrow="Billing"
      title="Clients"
      description="Outstanding is the open balance on sent, partial, and overdue invoices."
      actions={
        ws.allow("billing.write") ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            Add client
          </Button>
        ) : null
      }
    >
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search clients"
        resultCount={list.total}
        filters={[
          {
            id: "city",
            label: "City",
            asSelect: true,
            options: filterOptionsFromValues(ws.clients.map((client) => client.city)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[
          { header: "Client" },
          { header: "Email" },
          { header: "Phone" },
          { header: "City" },
          { header: "GSTIN" },
          { header: "Terms" },
          { header: "Outstanding", className: "text-right" },
          ...(ws.allow("billing.write") ? [{ header: "", className: "text-right" }] : []),
        ]}
        rows={list.visible.map((client) => {
          const cells = [
            <span key={client.id} className="font-semibold text-navy">
              {client.name}
            </span>,
            client.email || "—",
            client.phone || "—",
            client.city || "—",
            <span key={`${client.id}-gst`} className="font-mono text-xs text-slate-600">{client.gstin || "—"}</span>,
            client.paymentTerms || "Net 15",
            <span key={`${client.id}-bal`} className="block text-right">
              {inr(clientBalance(ws.invoices, client.id))}
            </span>,
          ];
          if (ws.allow("billing.write")) {
            cells.push(
              <div key={`${client.id}-actions`} className="flex justify-end gap-2">
                <button type="button" className="inline-flex h-8 items-center text-sm font-semibold text-teal hover:text-teal-deep" onClick={() => setEditing(client)}>
                  Edit
                </button>
                <button type="button" className="inline-flex h-8 items-center text-sm font-semibold text-slate-500 hover:text-rose-600" onClick={() => archiveClient(client.id)}>
                  Archive
                </button>
              </div>,
            );
          }
          return cells;
        })}
        rowHrefs={list.visible.map((client) => `/app/clients/${client.id}`)}
        empty="No clients yet."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Add client" description="Create a billing contact for this workspace.">
        <ClientForm
          submitLabel="Create client"
          onCancel={() => setCreateOpen(false)}
          onSubmit={(values) => {
            saveClient(values);
            setCreateOpen(false);
          }}
        />
      </Dialog>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit client"
        description="Keep billing contacts, GSTIN, and payment terms up to date."
      >
        {editing ? (
          <ClientForm
            key={editing.id}
            initial={{
              name: editing.name,
              email: editing.email,
              phone: editing.phone,
              city: editing.city,
              gstin: editing.gstin,
              address: editing.address,
              paymentTerms: editing.paymentTerms,
            }}
            submitLabel="Save changes"
            onCancel={() => setEditing(null)}
            onSubmit={(values) => {
              saveClient({ id: editing.id, ...values });
              setEditing(null);
            }}
          />
        ) : null}
      </Dialog>
    </Page>
  );
}

export function ClientDetailPage() {
  const ws = useWorkspace();
  const params = useParams<{ id: string }>();
  const [editOpen, setEditOpen] = useState(false);
  const client = ws.clients.find((item) => item.id === params.id);
  const ready = usePageReady(2000, `${params.id}-${ws.orgId}`);
  if (!ready) return <PageLoadingSkeleton title={client?.name ?? "Client"} variant="detail" />;
  if (!ws.org) return null;
  if (!client) return <Page title="Client not found"><BackLink href="/app/clients">All clients</BackLink></Page>;
  const invoices = ws.invoices.filter((invoice) => invoice.clientId === client.id);
  const payments = ws.payments.filter((payment) => invoices.some((invoice) => invoice.id === payment.invoiceId));
  const outstanding = clientBalance(ws.invoices, client.id);
  const totalBilled = invoices
    .filter((invoice) => invoice.status !== "void" && invoice.status !== "draft")
    .reduce((sum, invoice) => sum + invoiceTotals(invoice).total, 0);
  const totalCollected = payments.reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <Page
      eyebrow={client.city || "Client"}
      title={client.name}
      description={`${client.paymentTerms || "Net 15"}${client.gstin ? ` · GSTIN ${client.gstin}` : ""}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {ws.allow("billing.write") ? (
            <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
              Edit
            </Button>
          ) : null}
          <BackLink href="/app/clients">All clients</BackLink>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Outstanding"
          value={inr(outstanding)}
          hint={outstanding > 0 ? "Open balance awaiting payment" : "All settled"}
          tone={outstanding > 0 ? "bad" : "good"}
        />
        <Stat
          label="Total collected"
          value={inr(totalCollected)}
          hint={`${payments.length} ${payments.length === 1 ? "payment" : "payments"} recorded`}
          tone="good"
        />
        <Stat
          label="Total billed"
          value={inr(totalBilled)}
          hint={`${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"}`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left main column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Invoices Card */}
          <Card className="overflow-hidden p-0">
            <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-display text-base font-bold text-navy">Invoices</h2>
                <p className="mt-0.5 text-xs text-muted">All invoices issued to {client.name}.</p>
              </div>
              <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold text-navy tabular-nums">
                {invoices.length}
              </span>
            </div>
            {invoices.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line/80 bg-mist/40 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      <th className="px-5 py-3 sm:px-6">Invoice</th>
                      <th className="px-4 py-3">Due date</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-5 py-3 text-right sm:px-6">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {invoices.map((invoice) => {
                      const totals = invoiceTotals(invoice);
                      return (
                        <tr key={invoice.id} className="transition hover:bg-mist/30">
                          <td className="px-5 py-3.5 sm:px-6">
                            <Link
                              href={`/app/invoices/${invoice.id}`}
                              className="font-semibold text-navy transition hover:text-teal"
                            >
                              {invoice.number}
                            </Link>
                            <p className="mt-0.5 text-xs text-muted">Issued {formatDate(invoice.issueDate)}</p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                            {formatDate(invoice.dueDate)}
                          </td>
                          <td className="px-4 py-3.5 text-right tabular-nums">
                            <p className="font-semibold text-navy">{inr(totals.total)}</p>
                            {totals.balance > 0 && totals.balance < totals.total ? (
                              <p className="text-[11px] text-amber-700">Bal {inr(totals.balance)}</p>
                            ) : null}
                          </td>
                          <td className="px-5 py-3.5 text-right sm:px-6">
                            <StatusBadge value={invoice.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-muted">No invoices for this client yet.</p>
            )}
          </Card>

          {/* Payments Card */}
          <Card className="overflow-hidden p-0">
            <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-display text-base font-bold text-navy">Payment history</h2>
                <p className="mt-0.5 text-xs text-muted">Recorded collections across all invoices.</p>
              </div>
              <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold text-navy tabular-nums">
                {payments.length}
              </span>
            </div>
            {payments.length ? (
              <ul className="divide-y divide-line/70">
                {payments.map((payment) => {
                  const inv = invoices.find((item) => item.id === payment.invoiceId);
                  return (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm transition hover:bg-mist/30 sm:px-6"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-navy">{payment.method}</span>
                          {inv ? (
                            <Link
                              href={`/app/invoices/${inv.id}`}
                              className="rounded-md bg-mist px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 transition hover:text-teal"
                            >
                              {inv.number}
                            </Link>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-muted tabular-nums">{formatDate(payment.date)}</p>
                      </div>
                      <span className="font-display text-sm font-bold text-teal tabular-nums">
                        +{inr(payment.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-muted">No payments recorded yet.</p>
            )}
          </Card>
        </div>

        {/* Right sidebar column */}
        <div className="space-y-5 lg:col-span-4">
          <Card className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Client details</p>
            <dl className="divide-y divide-line/80 text-xs">
              <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                <dt className="text-muted">Email</dt>
                <dd className="truncate font-medium text-navy">{client.email || "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">Phone</dt>
                <dd className="font-medium text-navy tabular-nums">{client.phone || "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">Terms</dt>
                <dd className="font-semibold text-navy">{client.paymentTerms || "Net 15"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">GSTIN</dt>
                <dd className="font-mono font-medium text-navy">{client.gstin || "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">City</dt>
                <dd className="font-medium text-navy">{client.city || "—"}</dd>
              </div>
              {client.address ? (
                <div className="py-2.5 last:pb-0">
                  <dt className="text-muted">Address</dt>
                  <dd className="mt-1 leading-relaxed text-navy">{client.address}</dd>
                </div>
              ) : null}
            </dl>
          </Card>

          {ws.allow("billing.write") ? (
            <Card className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Quick actions</p>
              <Link
                href="/app/invoices/new"
                className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-teal px-4 text-sm font-semibold text-white transition hover:bg-teal/90"
              >
                New invoice
              </Link>
              <Button type="button" variant="outline" className="w-full" onClick={() => setEditOpen(true)}>
                Edit client details
              </Button>
            </Card>
          ) : null}
        </div>
      </div>

      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit client"
        description="Update contact details for this client."
        className="max-w-2xl"
      >
        <ClientForm
          key={client.id}
          initial={{
            name: client.name,
            email: client.email,
            phone: client.phone,
            city: client.city,
            gstin: client.gstin,
            address: client.address,
            paymentTerms: client.paymentTerms,
          }}
          submitLabel="Save changes"
          onCancel={() => setEditOpen(false)}
          onSubmit={(values) => {
            saveClient({ id: client.id, ...values });
            setEditOpen(false);
          }}
        />
      </Dialog>
    </Page>
  );
}

export function InvoicesPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.invoices,
    searchKeys: ["number", (invoice) => clientName(ws.clients, invoice.clientId)],
    initialFilters: { status: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Invoices" variant="table" />;
  if (!ws.org) return null;
  return (
    <Page
      eyebrow="Billing"
      title="Invoices"
      description="Issue, track, and collect against client invoices with configurable tax and discounts."
      actions={ws.allow("billing.write") ? <Link href="/app/invoices/new" className="inline-flex h-11 items-center rounded-xl bg-teal px-4 text-sm font-semibold text-white">New invoice</Link> : null}
    >
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search number or client"
        resultCount={list.total}
        filters={[
          {
            id: "status",
            options: [
              { value: "all", label: "All" },
              { value: "draft", label: "Draft" },
              { value: "sent", label: "Sent" },
              { value: "partial", label: "Partial" },
              { value: "overdue", label: "Overdue" },
              { value: "paid", label: "Paid" },
            ],
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[
          { header: "Number" },
          { header: "Client" },
          { header: "Status" },
          { header: "Issued" },
          { header: "Due" },
          { header: "Total", className: "text-right" },
          { header: "Balance", className: "text-right" },
        ]}
        rows={list.visible.map((invoice) => {
          const totals = invoiceTotals(invoice);
          return [
            <span key={invoice.id} className="font-semibold text-navy">{invoice.number}</span>,
            clientName(ws.clients, invoice.clientId),
            <StatusBadge value={invoice.status} />,
            formatDate(invoice.issueDate),
            formatDate(invoice.dueDate),
            <span className="block text-right tabular-nums">{inr(totals.total)}</span>,
            <span className="block text-right tabular-nums">{inr(totals.balance)}</span>,
          ];
        })}
        rowHrefs={list.visible.map((invoice) => `/app/invoices/${invoice.id}`)}
        empty="No invoices match."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

export function InvoiceFormPage() {
  const ws = useWorkspace();
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const existing = params.id ? ws.invoices.find((invoice) => invoice.id === params.id) : undefined;
  const [clientId, setClientId] = useState(existing?.clientId ?? ws.clients[0]?.id ?? "");
  const [dueDate, setDueDate] = useState(initialFormDate(existing?.dueDate));
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [lines, setLines] = useState<InvoiceLine[]>(existing?.lines ?? [{ description: "", quantity: 1, rate: 0 }]);
  const [taxRate, setTaxRate] = useState(Math.round((existing?.taxRate ?? 0.18) * 100));
  const [discount, setDiscount] = useState(existing?.discount ?? 0);
  const [poNumber, setPoNumber] = useState(existing?.poNumber ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const ready = usePageReady(2000, `${params.id ?? "new"}-${ws.orgId}`);
  if (!ready) return <PageLoadingSkeleton title="Invoice" variant="form" />;
  if (!ws.org) return null;
  if (params.id && !existing)
    return (
      <Page title="Invoice not found">
        <BackLink href="/app/invoices">All invoices</BackLink>
      </Page>
    );
  if (existing && existing.status !== "draft") {
    return <Page title="This invoice is locked" description="Only drafts can be edited."><BackLink href={`/app/invoices/${existing.id}`}>View invoice</BackLink></Page>;
  }

  function save(send: boolean) {
    const nextErrors = validateInvoiceForm({ clientId, dueDate, lines });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const id = saveInvoice({ id: existing?.id, clientId, dueDate, notes, lines, send, taxRate, discount, poNumber });
    if (id) router.push(`/app/invoices/${id}`);
  }

  return (
    <Page eyebrow="Billing" title={existing ? `Edit ${existing.number}` : "New invoice"}>
      <FormSection
        title="Invoice details"
        description="Tax applies after line discount. Only drafts remain editable."
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => save(false)}>Save draft</Button>
            <Button type="button" onClick={() => save(true)}>Save and send</Button>
          </>
        }
      >
        <Field label="Client" error={errors.clientId}>
          <Select
            value={clientId}
            onChange={(value) => {
              setClientId(value);
              if (errors.clientId) setErrors((current) => ({ ...current, clientId: "" }));
            }}
            options={ws.clients.map((client) => ({ value: client.id, label: client.name }))}
          />
        </Field>
        <Field label="Due date" error={errors.dueDate}>
          <DateInput
            className={inputClass(errors.dueDate)}
            value={dueDate}
            allowFuture
            onChange={(value) => {
              setDueDate(value);
              if (errors.dueDate) setErrors((current) => ({ ...current, dueDate: "" }));
            }}
          />
        </Field>
        <Field label="Tax %">
          <NumberInput className={inputClass()} min={0} max={100} value={taxRate} onChange={setTaxRate} />
        </Field>
        <Field label="Discount (₹)">
          <NumberInput className={inputClass()} min={0} value={discount} onChange={setDiscount} />
        </Field>
        <Field label="PO number">
          <input className={inputClass()} value={poNumber} onChange={(event) => setPoNumber(event.target.value)} placeholder="PO-1042" />
        </Field>
        <div className="space-y-2 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Line items</p>
          {lines.map((line, index) => (
            <div key={index} className="grid gap-2 md:grid-cols-[1fr_100px_140px]">
              <input
                className={inputClass(errors.lines)}
                placeholder="Description"
                value={line.description}
                onChange={(event) => {
                  setLines(lines.map((item, i) => (i === index ? { ...item, description: event.target.value } : item)));
                  if (errors.lines) setErrors((current) => ({ ...current, lines: "" }));
                }}
              />
              <NumberInput
                className={inputClass(errors.lines)}
                min={0}
                value={line.quantity}
                onChange={(quantity) => {
                  setLines(lines.map((item, i) => (i === index ? { ...item, quantity } : item)));
                  if (errors.lines) setErrors((current) => ({ ...current, lines: "" }));
                }}
              />
              <NumberInput
                className={inputClass(errors.lines)}
                min={0}
                value={line.rate}
                onChange={(rate) => {
                  setLines(lines.map((item, i) => (i === index ? { ...item, rate } : item)));
                  if (errors.lines) setErrors((current) => ({ ...current, lines: "" }));
                }}
              />
            </div>
          ))}
          {errors.lines ? <p className="text-xs text-rose-600">{errors.lines}</p> : null}
          <button type="button" className="text-sm font-semibold text-teal" onClick={() => setLines([...lines, { description: "", quantity: 1, rate: 0 }])}>
            Add line
          </button>
        </div>
        <div className="sm:col-span-2">
          <Field label="Notes" hint="Optional message shown on the invoice PDF and pay page.">
            <textarea className={`${fieldClass} h-24 py-2`} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </Field>
        </div>
      </FormSection>
    </Page>
  );
}

export function InvoiceDetailPage() {
  const ws = useWorkspace();
  const params = useParams<{ id: string }>();
  const invoice = ws.invoices.find((item) => item.id === params.id);
  const [copied, setCopied] = useState(false);
  const [partialAmount, setPartialAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paymentAccountId, setPaymentAccountId] = useState("");
  const [callState, setCallState] = useState<"idle" | "ringing" | "talking">("idle");
  const [callElapsedSec, setCallElapsedSec] = useState(0);
  const callTimersRef = useRef<number[]>([]);
  const [callLogs, setCallLogs] = useState<
    { id: string; outcome: "answered" | "missed"; duration?: string; note: string; at: string }[]
  >([]);
  const MAX_AI_CALLS = 3;
  const ready = usePageReady(2000, `${params.id}-${ws.orgId}`);

  useEffect(() => {
    return () => {
      callTimersRef.current.forEach((id) => window.clearTimeout(id));
      callTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (callState === "idle") {
      setCallElapsedSec(0);
      return;
    }
    const intervalId = window.setInterval(() => {
      setCallElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [callState]);
  if (!ready) return <PageLoadingSkeleton title="Invoice" variant="detail" />;
  if (!ws.org) return null;
  if (!invoice) return <Page title="Invoice not found"><BackLink href="/app/invoices">All invoices</BackLink></Page>;
  const defaultDepositAccountId =
    paymentAccountId ||
    (paymentMethod === "Cash"
      ? ws.accounts.find((a) => a.kind === "cash")?.id
      : ws.accounts.find((a) => a.kind === "collections")?.id ?? ws.accounts.find((a) => a.kind === "operating")?.id) ||
    ws.accounts[0]?.id ||
    "";
  const totals = invoiceTotals(invoice);
  const paidAmount = Math.max(0, totals.total - totals.balance);
  const collectedPct = totals.total > 0 ? Math.min(100, Math.round((paidAmount / totals.total) * 100)) : 0;
  const taxPct = Math.round(invoice.taxRate > 1 ? invoice.taxRate : invoice.taxRate * 100);
  const client = ws.clients.find((item) => item.id === invoice.clientId);
  const clientLabel = client?.name ?? clientName(ws.clients, invoice.clientId);
  const clientPhone = client?.phone || "+91 98101 10000";
  const canCallClient =
    ws.allow("billing.write") &&
    invoice.status !== "paid" &&
    invoice.status !== "draft" &&
    invoice.status !== "void" &&
    totals.balance > 0;
  const callsRemaining = Math.max(0, MAX_AI_CALLS - callLogs.length);
  const link = `${typeof window !== "undefined" ? window.location.origin : ""}/pay/${invoice.id}`;

  function formatCallTimer(totalSec: number) {
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function cancelAiCollectionCall() {
    callTimersRef.current.forEach((id) => window.clearTimeout(id));
    callTimersRef.current = [];
    setCallState("idle");
    setCallElapsedSec(0);
  }

  function startAiCollectionCall() {
    if (!invoice || callState !== "idle" || callsRemaining <= 0) return;
    cancelAiCollectionCall();
    const invoiceNumber = invoice.number;
    setCallElapsedSec(0);
    setCallState("ringing");
    const answered = Math.random() < 0.65;

    if (answered) {
      const ringMs = Math.floor(4000 + Math.random() * 3000); // 4–7s ringing before pickup
      const talkSec = 55 + Math.floor(Math.random() * 6); // 55–60s live AI conversation
      const t1 = window.setTimeout(() => {
        setCallElapsedSec(0);
        setCallState("talking");
        const t2 = window.setTimeout(() => {
          const notes = [
            `Client confirmed ${invoiceNumber} (${inr(totals.balance)}) is approved by accounts and will be settled via NEFT within 48 hours.`,
            `Client acknowledged the overdue balance of ${inr(totals.balance)} and requested the payment link on email to clear it by Friday.`,
            `Spoke with finance desk at ${clientLabel}; they confirmed payout is queued in this week's settlement batch.`,
          ];
          const pickedNote = notes[callLogs.length % notes.length];
          const timeLabel = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
          setCallLogs((prev) => [
            {
              id: `call_${Date.now()}`,
              outcome: "answered",
              duration: formatCallTimer(talkSec),
              note: pickedNote,
              at: timeLabel,
            },
            ...prev,
          ]);
          setCallState("idle");
        }, talkSec * 1000);
        callTimersRef.current.push(t2);
      }, ringMs);
      callTimersRef.current.push(t1);
    } else {
      const missedRingMs = Math.floor(12000 + Math.random() * 3000); // 12–15s ringing before no-answer
      const t1 = window.setTimeout(() => {
        const timeLabel = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
        setCallLogs((prev) => [
          {
            id: `call_${Date.now()}`,
            outcome: "missed",
            note: `No answer from ${clientLabel} (${clientPhone}). You can retry the AI call or send an email reminder.`,
            at: timeLabel,
          },
          ...prev,
        ]);
        setCallState("idle");
      }, missedRingMs);
      callTimersRef.current.push(t1);
    }
  }

  return (
    <Page
      eyebrow={clientLabel}
      title={invoice.number}
      description={invoice.notes || `Issued ${formatDate(invoice.issueDate)} · Due ${formatDate(invoice.dueDate)}`}
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left main column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Unified Invoice Sheet */}
          <Card className="overflow-hidden p-0">
            <div className="border-b border-line/80 bg-[linear-gradient(180deg,#f8fbfc_0%,#ffffff_100%)] px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {totals.balance > 0 ? "Balance due" : "Total invoiced"}
                  </p>
                  <p className="mt-1 font-display text-3xl font-bold tracking-tight text-navy tabular-nums sm:text-4xl">
                    {inr(totals.balance > 0 ? totals.balance : totals.total)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <StatusBadge value={invoice.status} />
                  <span className="text-xs text-muted tabular-nums">
                    Total {inr(totals.total)}
                  </span>
                </div>
              </div>

              {totals.total > 0 && invoice.status !== "draft" && invoice.status !== "void" ? (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>
                      Collected <span className="font-semibold text-navy tabular-nums">{inr(paidAmount)}</span> of{" "}
                      <span className="tabular-nums">{inr(totals.total)}</span>
                    </span>
                    <span className="font-semibold text-navy tabular-nums">{collectedPct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-mist">
                    <div
                      className="h-full rounded-full bg-teal transition-all duration-500"
                      style={{ width: `${collectedPct}%` }}
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {/* Metadata strip */}
            <div className="grid grid-cols-2 gap-3 border-b border-line/80 px-5 py-4 sm:grid-cols-4 sm:px-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Issued</p>
                <p className="mt-1 text-xs font-semibold text-navy tabular-nums">{formatDate(invoice.issueDate)}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Due date</p>
                <p className="mt-1 text-xs font-semibold text-navy tabular-nums">{formatDate(invoice.dueDate)}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Reminders</p>
                <p className="mt-1 text-xs font-semibold text-navy tabular-nums">{invoice.remindersSent}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">PO number</p>
                <p className="mt-1 truncate font-mono text-xs font-semibold text-navy">
                  {invoice.poNumber || "—"}
                </p>
              </div>
            </div>

            {/* Line items */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line/80 bg-mist/40 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    <th className="px-5 py-3 sm:px-6">Description</th>
                    <th className="px-4 py-3 text-right">Qty × rate</th>
                    <th className="px-5 py-3 text-right sm:px-6">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {invoice.lines.length ? (
                    invoice.lines.map((line, index) => (
                      <tr key={`${line.description}-${index}`} className="transition hover:bg-mist/30">
                        <td className="px-5 py-3.5 font-medium text-navy sm:px-6">{line.description}</td>
                        <td className="px-4 py-3.5 text-right text-slate-600 tabular-nums">
                          {line.quantity} × {inr(line.rate)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-navy tabular-nums sm:px-6">
                          {inr(lineAmount(line))}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-5 py-6 text-center text-sm text-muted">
                        No line items.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Totals block */}
            <div className="border-t border-line/80 bg-mist/25 px-5 py-4 sm:px-6">
              <div className="ml-auto max-w-xs space-y-2 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{inr(totals.subtotal)}</span>
                </div>
                {(invoice.discount ?? 0) > 0 ? (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Discount</span>
                    <span className="tabular-nums">−{inr(invoice.discount ?? 0)}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between text-slate-600">
                  <span>Tax ({taxPct}%)</span>
                  <span className="tabular-nums">{inr(totals.tax)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-2 font-semibold text-navy">
                  <span>Total</span>
                  <span className="tabular-nums">{inr(totals.total)}</span>
                </div>
                {paidAmount > 0 ? (
                  <div className="flex items-center justify-between text-teal">
                    <span>Paid</span>
                    <span className="tabular-nums">−{inr(paidAmount)}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between border-t border-line pt-2 font-display text-base font-bold text-navy">
                  <span>Balance due</span>
                  <span className="tabular-nums">{inr(totals.balance)}</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Record Payment Card */}
          {ws.allow("billing.write") &&
          invoice.status !== "paid" &&
          invoice.status !== "draft" &&
          invoice.status !== "void" &&
          totals.balance > 0 ? (
            <Card className="space-y-3">
              <div>
                <h2 className="font-display text-base font-bold text-navy">Record payment</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Post a full or partial collection directly to a bank or cash account.
                </p>
              </div>
              <PartialPaymentForm
                amount={partialAmount}
                method={paymentMethod}
                accountId={defaultDepositAccountId}
                accounts={ws.accounts}
                balance={totals.balance}
                onAmountChange={setPartialAmount}
                onMethodChange={(next) => {
                  setPaymentMethod(next);
                  if (next === "Cash") {
                    const cash = ws.accounts.find((a) => a.kind === "cash");
                    if (cash) setPaymentAccountId(cash.id);
                  }
                }}
                onAccountChange={setPaymentAccountId}
                onSubmit={() => {
                  const value = Number(partialAmount);
                  if (value > 0) recordPartialPayment(invoice.id, value, paymentMethod, defaultDepositAccountId);
                  setPartialAmount("");
                }}
              />
            </Card>
          ) : null}

          {/* AI Collection Call Section (Frontend Demo) */}
          {canCallClient || callLogs.length > 0 ? (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal ring-1 ring-teal/20">
                    <Sparkles className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-navy">AI collection call</h2>
                    <p className="text-xs text-muted">
                      Automated voice follow-up to {clientLabel} ({clientPhone})
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-semibold text-navy tabular-nums">
                  {callLogs.length} / {MAX_AI_CALLS} calls used
                </span>
              </div>

              {callState !== "idle" ? (
                <div className="flex items-center gap-4 rounded-2xl border border-teal/25 bg-[linear-gradient(135deg,#f0fafb_0%,#ffffff_100%)] px-4 py-4">
                  <div className="relative grid h-11 w-11 shrink-0 place-items-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-teal/30" />
                    <span className="relative grid h-11 w-11 place-items-center rounded-full bg-teal text-white shadow-sm">
                      <PhoneCall className="h-5 w-5" aria-hidden />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-navy">
                      {callState === "ringing"
                        ? `Calling ${clientLabel} (${clientPhone})…`
                        : `Connected · AI speaking with ${clientLabel}…`}
                    </p>
                    <p className="mt-0.5 text-xs text-muted tabular-nums">
                      {callState === "ringing"
                        ? `Ringing · ${formatCallTimer(callElapsedSec)}`
                        : `In call · ${formatCallTimer(callElapsedSec)} · Capturing payment confirmation`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-end gap-1" aria-hidden>
                      <span className="h-3 w-1 animate-pulse rounded-full bg-teal" />
                      <span className="h-5 w-1 animate-pulse rounded-full bg-teal [animation-delay:150ms]" />
                      <span className="h-4 w-1 animate-pulse rounded-full bg-teal [animation-delay:300ms]" />
                      <span className="h-6 w-1 animate-pulse rounded-full bg-teal [animation-delay:450ms]" />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-8 border-rose-200 px-3 text-xs text-rose-700 hover:bg-rose-50"
                      onClick={cancelAiCollectionCall}
                    >
                      Cancel call
                    </Button>
                  </div>
                </div>
              ) : null}

              {callLogs.length > 0 ? (
                <div className="space-y-2.5">
                  {callLogs.map((log, idx) => (
                    <div
                      key={log.id}
                      className={
                        log.outcome === "answered"
                          ? "rounded-xl border border-teal/25 bg-teal/5 p-3.5"
                          : "rounded-xl border border-amber-200 bg-amber-50/70 p-3.5"
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy">
                          {log.outcome === "answered" ? (
                            <CheckCircle2 className="h-4 w-4 text-teal" aria-hidden />
                          ) : (
                            <PhoneMissed className="h-4 w-4 text-amber-600" aria-hidden />
                          )}
                          {log.outcome === "answered" ? "Call answered · Success" : "Client did not pick up"}
                          {log.duration ? (
                            <span className="font-normal text-muted tabular-nums">· {log.duration}</span>
                          ) : null}
                        </span>
                        <span className="text-[11px] text-muted tabular-nums">
                          Attempt #{callLogs.length - idx} · {log.at}
                        </span>
                      </div>
                      <p className="mt-2 rounded-lg bg-white/80 px-3 py-2 text-xs leading-relaxed text-slate-700">
                        <span className="font-semibold text-navy">AI note: </span>
                        {log.note}
                      </p>
                      {log.outcome === "missed" && idx === 0 && canCallClient ? (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <Button
                            type="button"
                            className="h-8 px-3 text-xs"
                            disabled={callState !== "idle" || callsRemaining <= 0}
                            onClick={startAiCollectionCall}
                          >
                            {callsRemaining > 0 ? "Call again" : "Call limit reached"}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-8 px-3 text-xs"
                            onClick={() => sendReminder(invoice.id)}
                          >
                            Send reminder instead
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : callState === "idle" ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line bg-mist/40 px-4 py-3.5">
                  <p className="text-xs text-slate-600">
                    No AI collection calls placed yet. You can place up to {MAX_AI_CALLS} calls for this invoice.
                  </p>
                  <Button
                    type="button"
                    className="h-9 px-3.5 text-xs"
                    disabled={callsRemaining <= 0}
                    onClick={startAiCollectionCall}
                  >
                    <Phone className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Start AI call
                  </Button>
                </div>
              ) : null}
            </Card>
          ) : null}
        </div>

        {/* Right sidebar column */}
        <div className="space-y-5 lg:col-span-4">
          {ws.allow("billing.write") ? (
            <Card className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Actions</p>
              <div className="flex flex-col gap-2">
                {invoice.status === "draft" ? (
                  <Button className="w-full" onClick={() => markInvoiceSent(invoice.id)}>
                    Mark sent
                  </Button>
                ) : null}
                {invoice.status === "draft" ? (
                  <Link
                    href={`/app/invoices/${invoice.id}/edit`}
                    className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-semibold text-navy transition hover:bg-mist"
                  >
                    Edit invoice
                  </Link>
                ) : null}
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={async () => {
                    createPaymentLink(invoice.id);
                    await navigator.clipboard.writeText(link);
                    setCopied(true);
                  }}
                >
                  {copied ? "Link copied" : "Copy pay link"}
                </Button>
                <Link
                  href={`/pay/${invoice.id}`}
                  className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-teal/30 bg-teal/5 px-4 text-sm font-semibold text-teal transition hover:bg-teal/10"
                >
                  Open pay page
                </Link>
                {invoice.status !== "paid" && invoice.status !== "draft" && invoice.status !== "void" ? (
                  <Button
                    type="button"
                    className="w-full"
                    disabled={callState !== "idle" || callsRemaining <= 0}
                    onClick={startAiCollectionCall}
                  >
                    <PhoneCall className="mr-1.5 h-4 w-4" aria-hidden />
                    {callState !== "idle"
                      ? "Calling client…"
                      : callsRemaining > 0
                        ? `AI collection call (${callsRemaining}/${MAX_AI_CALLS} left)`
                        : "AI call limit reached (3/3)"}
                  </Button>
                ) : null}
                {invoice.status !== "paid" && invoice.status !== "draft" && invoice.status !== "void" ? (
                  <Button variant="outline" className="w-full" onClick={() => sendReminder(invoice.id)}>
                    Send reminder
                  </Button>
                ) : null}
                {invoice.status !== "paid" && invoice.status !== "void" && invoice.status !== "draft" ? (
                  <Button
                    variant="outline"
                    className="w-full border-rose-200 text-rose-700 hover:bg-rose-50"
                    onClick={() => voidInvoice(invoice.id)}
                  >
                    Void invoice
                  </Button>
                ) : null}
              </div>
            </Card>
          ) : null}

          <Card className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Invoice summary</p>
            <dl className="divide-y divide-line/80 text-xs">
              <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                <dt className="text-muted">Client</dt>
                <dd className="truncate font-semibold text-navy">{clientLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">Phone</dt>
                <dd className="font-medium text-teal tabular-nums">
                  <a href={`tel:${clientPhone.replace(/\s+/g, "")}`} className="hover:underline">
                    {clientPhone}
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">Invoice #</dt>
                <dd className="font-mono font-semibold text-navy">{invoice.number}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">Line items</dt>
                <dd className="font-semibold text-navy tabular-nums">{invoice.lines.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
                <dt className="text-muted">Tax rate</dt>
                <dd className="font-semibold text-navy tabular-nums">{taxPct}%</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </Page>
  );
}

export function PayPage() {
  const params = useParams<{ id: string }>();
  const ready = usePageReady(2000, params.id);
  const state = useDemoState();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!ready || !mounted) return <PageLoadingSkeleton title="Invoice" variant="form" />;
  const invoice = state.invoices.find((item) => item.id === params.id);
  const org = state.organizations.find((item) => item.id === invoice?.organizationId);
  const client = state.clients.find((item) => item.id === invoice?.clientId);
  if (!invoice || !org) {
    return <div className="grid min-h-screen place-items-center bg-canvas text-navy">Invoice not found.</div>;
  }
  const totals = invoiceTotals(invoice);
  return (
    <PayCheckout
      invoice={invoice}
      org={org}
      client={client}
      amount={totals.balance || totals.total}
    />
  );
}

export function PaymentLinksPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.paymentLinks,
    searchKeys: [
      "code",
      "status",
      (link) => ws.invoices.find((item) => item.id === link.invoiceId)?.number ?? link.invoiceId,
    ],
    initialFilters: { status: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Payment links" variant="table" />;
  if (!ws.org) return null;
  const unpaid = ws.invoices.filter((invoice) => !["paid", "draft"].includes(invoice.status) && !ws.paymentLinks.some((link) => link.invoiceId === invoice.id));
  return (
    <Page eyebrow="Billing" title="Payment links" description="Each link opens the public pay page for that invoice.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search invoice, code, or status"
        resultCount={list.total}
        filters={[
          {
            id: "status",
            options: filterOptionsFromValues(ws.paymentLinks.map((link) => link.status)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[
          { header: "Invoice" },
          { header: "Code" },
          { header: "Created" },
          { header: "Status" },
          { header: "Link" },
          ...(ws.allow("billing.write") ? [{ header: "" }] : []),
        ]}
        rows={list.visible.map((link) => {
          const invoice = ws.invoices.find((item) => item.id === link.invoiceId);
          const cells = [
            invoice?.number ?? link.invoiceId,
            <span key={`${link.id}-code`} className="font-mono text-xs">{link.code}</span>,
            formatDate(link.createdAt),
            <StatusBadge value={link.status} />,
            <span key={link.id} className="inline-flex h-8 items-center font-semibold text-teal">Open</span>,
          ];
          if (ws.allow("billing.write") && link.status !== "paid" && link.status !== "revoked") {
            cells.push(
              <button key={`${link.id}-revoke`} type="button" className="inline-flex h-8 items-center text-sm font-semibold text-slate-500 hover:text-rose-600" onClick={() => revokePaymentLink(link.id)}>
                Revoke
              </button>,
            );
          } else if (ws.allow("billing.write")) {
            cells.push("—");
          }
          return cells;
        })}
        rowHrefs={list.visible.map((link) => `/pay/${link.invoiceId}`)}
        empty="No payment links yet."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
      {ws.allow("billing.write") && unpaid.length ? (
        <Card>
          <p className="mb-2 text-sm text-slate-600">Create a link for an open invoice.</p>
          <div className="flex flex-wrap gap-2">
            {unpaid.map((invoice) => (
              <Button key={invoice.id} variant="outline" onClick={() => createPaymentLink(invoice.id)}>{invoice.number}</Button>
            ))}
          </div>
        </Card>
      ) : null}
    </Page>
  );
}

export function CollectionsPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Collections" variant="stats-table" />;
  if (!ws.org) return null;
  const groups = ["Current", "1–30 days", "31–60 days", "60+ days"].map((label) => {
    const amount = ws.invoices
      .filter((invoice) => !["draft", "paid"].includes(invoice.status))
      .filter((invoice) => {
        const days = daysPastDue(invoice.dueDate);
        if (label === "Current") return days <= 0;
        if (label === "1–30 days") return days > 0 && days <= 30;
        if (label === "31–60 days") return days > 30 && days <= 60;
        return days > 60;
      })
      .reduce((sum, invoice) => sum + invoiceTotals(invoice).balance, 0);
    return { label, amount };
  });
  return (
    <Page eyebrow="Billing" title="Collections" description={`Open invoices grouped by how late they are, as of ${formatDate(getDemoToday())}.`}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {groups.map((group) => <Stat key={group.label} label={group.label} value={inr(group.amount)} />)}
      </div>
      <Stat label="Total outstanding" value={inr(ws.metrics.outstanding)} />
      <DataTable
        columns={[
          { header: "Invoice" },
          { header: "Client" },
          { header: "Status" },
          { header: "Due" },
          { header: "Days late" },
          { header: "Balance", className: "text-right" },
        ]}
        rows={ws.invoices
          .filter((invoice) => !["draft", "paid", "void"].includes(invoice.status))
          .map((invoice) => [
            <span key={invoice.id} className="font-semibold text-navy">{invoice.number}</span>,
            clientName(ws.clients, invoice.clientId),
            <StatusBadge value={invoice.status} />,
            formatDate(invoice.dueDate),
            daysPastDue(invoice.dueDate),
            <span className="block text-right tabular-nums">{inr(invoiceTotals(invoice).balance)}</span>,
          ])}
        rowHrefs={ws.invoices
          .filter((invoice) => !["draft", "paid", "void"].includes(invoice.status))
          .map((invoice) => `/app/invoices/${invoice.id}`)}
        empty="No open receivables."
        pageSize={10}
      />
    </Page>
  );
}

export function RecurringPage() {
  const ws = useWorkspace();
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState(ws.clients[0]?.id ?? "");
  const [amount, setAmount] = useState(0);
  const [interval, setBillingInterval] = useState("Monthly");
  const [nextDate, setNextDate] = useState(initialFormDate());
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.recurring,
    searchKeys: ["name", (item) => clientName(ws.clients, item.clientId)],
    initialFilters: { active: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Recurring payments" variant="table" />;
  if (!ws.org) return null;
  return (
    <Page
      eyebrow="Billing"
      title="Recurring payments"
      description="Subscription-style schedules that feed MRR when active."
      actions={
        ws.allow("billing.write") ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>Add schedule</Button>
        ) : null
      }
    >
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search schedule or client"
        resultCount={list.total}
        filters={[
          {
            id: "active",
            options: [
              { value: "all", label: "All" },
              { value: "true", label: "Active" },
              { value: "false", label: "Paused" },
            ],
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[{ header: "Schedule" }, { header: "Client" }, { header: "Status" }, { header: "Next" }, { header: "Amount", className: "text-right" }, { header: "" }]}
        rows={list.visible.map((item) => [
          item.name,
          clientName(ws.clients, item.clientId),
          <StatusBadge value={item.active ? "active" : "paused"} />,
          formatDate(item.nextDate),
          <span className="block text-right">{inr(item.amount)} · {item.interval}</span>,
          ws.allow("billing.write") ? (
            <div key={item.id} className="flex justify-end gap-2">
              <button type="button" className="text-sm font-semibold text-teal" onClick={() => toggleRecurring(item.id)}>
                {item.active ? "Pause" : "Resume"}
              </button>
              <button type="button" className="text-sm font-semibold text-slate-500 hover:text-rose-600" onClick={() => archiveRecurring(item.id)}>
                Archive
              </button>
            </div>
          ) : (
            "—"
          ),
        ])}
        empty="No recurring schedules."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add recurring schedule"
        description="Creates an active billing cadence for this client."
        className="max-w-2xl"
      >
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!clientId || !name.trim() || amount <= 0) return;
            saveRecurring({ clientId, name, amount, interval, nextDate });
            setCreateOpen(false);
            setName("");
            setAmount(0);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Schedule name">
              <input className={inputClass()} value={name} onChange={(e) => setName(e.target.value)} placeholder="Monthly retainer" />
            </Field>
            <Field label="Client">
              <Select value={clientId} onChange={setClientId} options={ws.clients.map((c) => ({ value: c.id, label: c.name }))} />
            </Field>
          </div>
          <RecurringAmountFields amount={amount} interval={interval} nextDate={nextDate} setAmount={setAmount} setBillingInterval={setBillingInterval} setNextDate={setNextDate} />
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create schedule</Button>
          </div>
        </form>
      </Dialog>
    </Page>
  );
}

function RecurringAmountFields({
  amount,
  interval,
  nextDate,
  setAmount,
  setBillingInterval,
  setNextDate,
}: {
  amount: number;
  interval: string;
  nextDate: string;
  setAmount: (n: number) => void;
  setBillingInterval: (v: string) => void;
  setNextDate: (v: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Amount">
        <NumberInput className={inputClass()} min={0} value={amount} onChange={setAmount} />
      </Field>
      <Field label="Interval">
        <Select value={interval} onChange={setBillingInterval} options={["Monthly", "Quarterly", "Yearly"]} />
      </Field>
      <Field label="Next charge">
        <DateInput value={nextDate} onChange={setNextDate} allowFuture />
      </Field>
    </div>
  );
}

export function PaymentsPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.payments,
    searchKeys: [
      "method",
      (payment) => ws.invoices.find((item) => item.id === payment.invoiceId)?.number ?? payment.invoiceId,
    ],
    initialFilters: { status: "all", method: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Payment history" variant="table" />;
  if (!ws.org) return null;
  return (
    <Page eyebrow="Billing" title="Payment history" description="Money received against invoices.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search invoice or method"
        resultCount={list.total}
        filters={[
          {
            id: "status",
            options: filterOptionsFromValues(ws.payments.map((payment) => payment.status)),
          },
          {
            id: "method",
            label: "Method",
            asSelect: true,
            options: filterOptionsFromValues(ws.payments.map((payment) => payment.method)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[
          { header: "Date" },
          { header: "Invoice" },
          { header: "Account" },
          { header: "Method" },
          { header: "Status" },
          { header: "Amount", className: "text-right" },
        ]}
        rows={list.visible.map((payment) => {
          const invoice = ws.invoices.find((item) => item.id === payment.invoiceId);
          const account = payment.accountId ? ws.accounts.find((a) => a.id === payment.accountId) : undefined;
          return [
            formatDate(payment.date),
            invoice ? <span className="font-semibold text-navy">{invoice.number}</span> : payment.invoiceId,
            account ? (
              <span className="text-xs text-slate-600">{account.name} · {account.institution}</span>
            ) : (
              <span className="text-xs text-slate-400">—</span>
            ),
            payment.method,
            <StatusBadge value={payment.status} />,
            <span className="block text-right"><Money amount={payment.amount} type="income" /></span>,
          ];
        })}
        rowHrefs={list.visible.map((payment) => {
          const invoice = ws.invoices.find((item) => item.id === payment.invoiceId);
          return invoice ? `/app/invoices/${invoice.id}` : undefined;
        })}
        empty="No payments recorded."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

export function OverduePage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const overdueRows = useMemo(() => ws.invoices.filter((invoice) => invoice.status === "overdue"), [ws.invoices]);
  const list = useListQuery({
    rows: overdueRows,
    searchKeys: ["number", (invoice) => clientName(ws.clients, invoice.clientId)],
  });
  if (!ready) return <PageLoadingSkeleton title="Overdue invoices" variant="table" />;
  if (!ws.org) return null;
  return (
    <Page eyebrow="Billing" title="Overdue invoices" description="Past the due date and still unpaid.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search invoice or client"
        resultCount={list.total}
      />
      <DataTable
        columns={[
          { header: "Invoice" },
          { header: "Client" },
          { header: "Due" },
          { header: "Days late" },
          { header: "Status" },
          { header: "Balance", className: "text-right" },
          { header: "" },
        ]}
        rows={list.visible.map((invoice) => [
          <span key={invoice.id} className="font-semibold text-navy">{invoice.number}</span>,
          clientName(ws.clients, invoice.clientId),
          formatDate(invoice.dueDate),
          daysPastDue(invoice.dueDate),
          <StatusBadge value={invoice.status} />,
          <span className="block text-right tabular-nums">{inr(invoiceTotals(invoice).balance)}</span>,
          ws.allow("billing.write") ? (
            <button
              type="button"
              className="inline-flex h-8 items-center text-sm font-semibold text-teal hover:text-teal-deep"
              onClick={() => sendReminder(invoice.id)}
            >
              Remind
            </button>
          ) : (
            "—"
          ),
        ])}
        rowHrefs={list.visible.map((invoice) => `/app/invoices/${invoice.id}`)}
        empty="Nothing is overdue."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

export function AutomationPage() {
  const ws = useWorkspace();
  const [createOpen, setCreateOpen] = useState(false);
  const [ruleName, setRuleName] = useState("");
  const [ruleTiming, setRuleTiming] = useState("3 days overdue");
  const [templateId, setTemplateId] = useState(ws.emailTemplates[0]?.id ?? "");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const templates = useMemo(() => ws.emailTemplates, [ws.emailTemplates]);
  const ready = usePageReady(2000, ws.orgId);
  if (!ready) return <PageLoadingSkeleton title="Email automation" variant="form" />;
  if (!ws.org) return null;
  return (
    <Page
      eyebrow="Billing"
      title="Email automation"
      description="Rules and templates for collections. Sends are queued through the mail provider API (simulated)."
      actions={
        ws.allow("billing.write") ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>Add rule</Button>
        ) : null
      }
    >
      <div className="grid gap-3">
        {ws.automationRules.map((rule) => (
          <Card key={rule.id}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">{rule.name}</p>
                <p className="text-sm text-slate-500">{rule.timing}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={!ws.allow("billing.write")}
                  onClick={() => toggleAutomation(rule.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${rule.enabled ? "bg-teal text-white" : "bg-slate-100 text-slate-600"}`}
                >
                  {rule.enabled ? "On" : "Off"}
                </button>
                {ws.allow("billing.write") ? (
                  <button type="button" className="text-xs font-semibold text-slate-500 hover:text-rose-600" onClick={() => archiveAutomationRule(rule.id)}>
                    Archive
                  </button>
                ) : null}
              </div>
            </div>
          </Card>
        ))}
      </div>
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Add automation rule" description="Trigger a template when an invoice hits the timing threshold.">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!ruleName.trim() || !templateId) return;
            saveAutomationRule({ name: ruleName, timing: ruleTiming, templateId });
            setCreateOpen(false);
            setRuleName("");
          }}
        >
          <Field label="Rule name">
            <input className={inputClass()} value={ruleName} onChange={(e) => setRuleName(e.target.value)} placeholder="Overdue reminder" />
          </Field>
          <Field label="Timing">
            <input className={inputClass()} value={ruleTiming} onChange={(e) => setRuleTiming(e.target.value)} placeholder="3 days overdue" />
          </Field>
          <Field label="Template">
            <Select
              value={templateId}
              onChange={setTemplateId}
              options={templates.map((t) => ({ value: t.id, label: t.name }))}
            />
          </Field>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create rule</Button>
          </div>
        </form>
      </Dialog>
      {templates.map((template) => (
        <Card key={template.id}>
          <p className="font-semibold text-navy">{template.name}</p>
          <p className="text-sm text-slate-500">{template.subject}</p>
          <textarea
            className={`${errors[template.id] ? inputClass(errors[template.id]) : fieldClass} mt-3 h-28 py-2`}
            disabled={!ws.allow("billing.write")}
            value={drafts[template.id] ?? template.body}
            onChange={(event) => {
              setDrafts({ ...drafts, [template.id]: event.target.value });
              if (errors[template.id]) setErrors((current) => ({ ...current, [template.id]: "" }));
            }}
          />
          {errors[template.id] ? <p className="mt-1 text-xs text-rose-600">{errors[template.id]}</p> : null}
          {ws.allow("billing.write") ? (
            <Button
              className="mt-3"
              variant="outline"
              onClick={() => {
                const body = drafts[template.id] ?? template.body;
                if (!body.trim()) {
                  setErrors((current) => ({ ...current, [template.id]: "Template body is required." }));
                  return;
                }
                updateTemplate(template.id, body);
                setErrors((current) => ({ ...current, [template.id]: "" }));
              }}
            >
              Save template
            </Button>
          ) : null}
        </Card>
      ))}
    </Page>
  );
}
