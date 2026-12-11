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
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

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
  return (
    <Page
      eyebrow={client.city || "Client"}
      title={client.name}
      description={`${client.email || "No email"} · ${client.phone || "No phone"} · ${client.paymentTerms || "Net 15"}${client.gstin ? ` · GSTIN ${client.gstin}` : ""}`}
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
      <Stat label="Outstanding" value={inr(clientBalance(ws.invoices, client.id))} />
      <Card>
        <h2 className="font-display text-lg font-bold text-navy">Invoices</h2>
        <ul className="mt-3 divide-y divide-line">
          {invoices.map((invoice) => (
            <li key={invoice.id} className="flex items-center justify-between py-2 text-sm">
              <Link href={`/app/invoices/${invoice.id}`} className="font-semibold text-navy hover:text-teal">{invoice.number}</Link>
              <StatusBadge value={invoice.status} />
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="font-display text-lg font-bold text-navy">Payments</h2>
        {payments.length ? payments.map((payment) => (
          <p key={payment.id} className="mt-2 text-sm text-slate-600">{formatDate(payment.date)} · {payment.method} · {inr(payment.amount)}</p>
        )) : <p className="mt-2 text-sm text-slate-500">No payments yet.</p>}
      </Card>
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit client" description="Update contact details for this client.">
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
    <Page eyebrow="Billing" title={existing ? `Edit ${existing.number}` : "New invoice"} actions={<BackLink href="/app/invoices">All invoices</BackLink>}>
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
  const ready = usePageReady(2000, `${params.id}-${ws.orgId}`);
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
  const link = `${typeof window !== "undefined" ? window.location.origin : ""}/pay/${invoice.id}`;
  return (
    <Page
      eyebrow={clientName(ws.clients, invoice.clientId)}
      title={invoice.number}
      description={invoice.notes}
      actions={<BackLink href="/app/invoices">All invoices</BackLink>}
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge value={invoice.status} />
        <span className="text-sm text-slate-500">
          Issued {formatDate(invoice.issueDate)} · Due {formatDate(invoice.dueDate)}
          {invoice.poNumber ? ` · PO ${invoice.poNumber}` : ""} · Reminders {invoice.remindersSent}
        </span>
      </div>
      <DataTable
        columns={[
          { header: "Description" },
          { header: "Qty × rate", className: "text-right", icon: false },
          { header: "Amount", className: "text-right" },
        ]}
        rows={invoice.lines.map((line) => [
          line.description,
          <span className="block text-right tabular-nums">{line.quantity} × {inr(line.rate)}</span>,
          <span className="block text-right font-semibold tabular-nums">{inr(lineAmount(line))}</span>,
        ])}
        empty="No line items."
        pageSize={100}
      />
      <Card className="space-y-1 text-sm text-slate-600">
        <p className="flex justify-between"><span>Subtotal</span><span>{inr(totals.subtotal)}</span></p>
        {(invoice.discount ?? 0) > 0 ? <p className="flex justify-between"><span>Discount</span><span>−{inr(invoice.discount ?? 0)}</span></p> : null}
        <p className="flex justify-between">
          <span>Tax {Math.round((invoice.taxRate > 1 ? invoice.taxRate : invoice.taxRate * 100))}%</span>
          <span>{inr(totals.tax)}</span>
        </p>
        <p className="flex justify-between font-semibold text-navy"><span>Total</span><span>{inr(totals.total)}</span></p>
        <p className="flex justify-between"><span>Balance</span><span>{inr(totals.balance)}</span></p>
      </Card>
      {ws.allow("billing.write") ? (
        <>
          <div className="flex flex-wrap gap-2">
            {invoice.status === "draft" ? <Button onClick={() => markInvoiceSent(invoice.id)}>Mark sent</Button> : null}
            {invoice.status === "draft" ? <Link href={`/app/invoices/${invoice.id}/edit`} className="inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold text-navy">Edit</Link> : null}
            {invoice.status !== "paid" && invoice.status !== "draft" && invoice.status !== "void" ? (
              <Button variant="outline" onClick={() => sendReminder(invoice.id)}>Send reminder</Button>
            ) : null}
            {invoice.status !== "paid" && invoice.status !== "void" && invoice.status !== "draft" ? (
              <Button variant="outline" onClick={() => voidInvoice(invoice.id)}>Void invoice</Button>
            ) : null}
            <Button
              variant="secondary"
              onClick={async () => {
                createPaymentLink(invoice.id);
                await navigator.clipboard.writeText(link);
                setCopied(true);
              }}
            >
              {copied ? "Link copied" : "Copy pay link"}
            </Button>
            <Link href={`/pay/${invoice.id}`} className="inline-flex h-11 items-center text-sm font-semibold text-teal">Open pay page</Link>
          </div>
          {invoice.status !== "paid" && invoice.status !== "draft" && invoice.status !== "void" && totals.balance > 0 ? (
            <Card>
              <p className="text-sm font-semibold text-navy">Record partial payment</p>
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
        </>
      ) : null}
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
