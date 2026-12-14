"use client";

import {
  BackLink,
  Bars,
  Card,
  DataTable,
  DateInput,
  Field,
  ListToolbar,
  Money,
  NumberInput,
  Page,
  PageLoadingSkeleton,
  Pagination,
  SkeletonBlock,
  Stat,
  StatusBadge,
  inputClass,
} from "@/components/app/ui";
import { BudgetForm } from "@/components/forms/BudgetForm";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";
import {
  archiveAccount,
  archiveBudget,
  archiveExpense,
  archiveTransaction,
  categorizeTransaction,
  linkExpenseToTransaction,
  saveAccount,
  saveBudget,
  saveExpense,
  saveTransaction,
  setExpenseStatus,
  syncAccount,
  unlinkTransaction,
} from "@/lib/actions";
import {
  budgetSpent,
  getDemoMonth,
  initialFormDate,
  monthLongLabel,
  monthShortLabel,
  trailingFlow,
  yearlyFlow,
} from "@/lib/finance";
import { budgetPeriodMonths, monthKeysBetween, shiftMonth } from "@/lib/demo-calendar";
import { downloadText, formatDate, formatWhen, inr, money, toCsv } from "@/lib/format";
import { filterOptionsFromValues, useListQuery } from "@/lib/use-list-query";
import { usePageReady } from "@/lib/use-page-ready";
import { useWorkspace } from "@/lib/use-workspace";
import type { BankAccount, Budget } from "@/types/demo";
import { FileUp, Link2, Paperclip, Unlink, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const categories = ["Revenue", "Payroll", "Marketing", "Operations", "Software", "Transfer", "Travel", "Utilities"];
const accountKinds = ["operating", "collections", "savings", "payroll", "cash"];
const transactionTypes = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
  { value: "transfer", label: "Transfer" },
] as const;

function accountLabel(ws: ReturnType<typeof useWorkspace>, accountId: string) {
  const account = ws.accounts.find((item) => item.id === accountId);
  if (!account) return "—";
  return `${account.name} · ${account.mask}`;
}

function RowActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>;
}

export function AccountsPage() {
  const ws = useWorkspace();
  const [createOpen, setCreateOpen] = useState(false);
  const [syncingIds, setSyncingIds] = useState<Record<string, boolean>>({});
  const ready = usePageReady(2000, ws.orgId);

  function handleSyncAccount(id: string) {
    if (syncingIds[id]) return;
    setSyncingIds((current) => ({ ...current, [id]: true }));
    const delay = Math.floor(650 + Math.random() * 800);
    window.setTimeout(() => {
      syncAccount(id);
      setSyncingIds((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }, delay);
  }
  const list = useListQuery({
    rows: ws.accounts.map((account) => ({ ...account, currency: account.currency || "INR" })),
    searchKeys: ["name", "institution", "kind", "mask", "ifsc", "currency", "swift", "country"],
    initialFilters: { kind: "all", currency: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Bank accounts" variant="table" />;
  if (!ws.org) return null;
  const cashAccounts = ws.accounts.filter((account) => account.kind === "cash");
  const bankAccounts = ws.accounts.filter((account) => account.kind !== "cash");
  const cashInHand = cashAccounts.reduce((sum, account) => sum + account.balance, 0);
  const bankTotal = bankAccounts.reduce((sum, account) => sum + account.balance, 0);
  return (
    <Page
      eyebrow="Finance"
      title="Bank accounts"
      description="Domestic, international, and cash-in-hand accounts connected to this workspace."
      actions={
        ws.allow("finance.write") ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            Add account
          </Button>
        ) : null
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Bank balances" value={inr(bankTotal)} hint={`${bankAccounts.length} connected bank accounts`} />
        <Stat label="Cash in hand" value={inr(cashInHand)} hint={`${cashAccounts.length} petty cash ${cashAccounts.length === 1 ? "drawer" : "drawers"}`} tone="good" />
        <Stat label="Total liquidity" value={inr(bankTotal + cashInHand)} hint="Banks + cash in hand" />
      </div>
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search name, bank, currency, or IFSC"
        resultCount={list.total}
        filters={[
          {
            id: "kind",
            label: "Kind",
            options: filterOptionsFromValues(ws.accounts.map((account) => account.kind)),
          },
          {
            id: "currency",
            label: "Currency",
            asSelect: true,
            options: filterOptionsFromValues(ws.accounts.map((account) => account.currency || "INR")),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[
          { header: "Name" },
          { header: "Bank" },
          { header: "Currency" },
          { header: "Kind" },
          { header: "Mask / IFSC" },
          { header: "Balance", className: "text-right" },
          { header: "Synced" },
          ...(ws.allow("finance.write") ? [{ header: "", className: "text-right" }] : []),
        ]}
        rows={list.visible.map((account) => {
          const isSyncing = Boolean(syncingIds[account.id]);
          const currency = account.currency || "INR";
          const maskIfsc = account.swift
            ? `${account.mask} · ${account.swift}`
            : account.ifsc
              ? `${account.mask} · ${account.ifsc}`
              : `···· ${account.mask}`;
          const cells: ReactNode[] = [
            <span key={`${account.id}-name`} className="font-semibold text-navy">
              {account.name}
            </span>,
            account.institution,
            <StatusBadge key={`${account.id}-ccy`} value={currency} />,
            <span key={`${account.id}-kind`} className="capitalize">{account.kind}</span>,
            <span key={`${account.id}-mask`} className="font-mono text-xs text-slate-600">{maskIfsc}</span>,
            isSyncing ? (
              <SkeletonBlock key={`${account.id}-bal`} className="ml-auto h-5 w-24 rounded-md" />
            ) : (
              <span key={`${account.id}-bal`} className="block text-right font-semibold tabular-nums">
                {money(account.balance, currency)}
              </span>
            ),
            isSyncing ? (
              <SkeletonBlock key={`${account.id}-sync`} className="h-4 w-24 rounded-md" />
            ) : (
              <span key={`${account.id}-sync`} className="text-xs text-slate-500">
                {account.lastSyncedAt ? formatWhen(account.lastSyncedAt) : "—"}
              </span>
            ),
          ];
          if (ws.allow("finance.write")) {
            cells.push(
              <RowActions key={`${account.id}-actions`}>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 px-3"
                  disabled={isSyncing}
                  onClick={() => handleSyncAccount(account.id)}
                >
                  {isSyncing ? "Syncing…" : "Sync"}
                </Button>
                <Button type="button" variant="outline" className="h-9 px-3" onClick={() => archiveAccount(account.id)}>
                  Archive
                </Button>
              </RowActions>,
            );
          }
          return cells;
        })}
        rowHrefs={list.visible.map((account) => `/app/accounts/${account.id}`)}
        empty="No accounts match these filters."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add bank account"
        description="Connect a book account with opening balance and bank metadata."
        className="max-w-2xl"
      >
        <AccountForm
          submitLabel="Create account"
          onCancel={() => setCreateOpen(false)}
          onSubmit={(values) => {
            saveAccount(values);
            setCreateOpen(false);
          }}
        />
      </Dialog>
    </Page>
  );
}

function AccountForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: {
    id?: string;
    name: string;
    institution: string;
    mask: string;
    kind: string;
    balance: number;
    ifsc?: string;
    currency?: string;
    country?: string;
    swift?: string;
  };
  submitLabel: string;
  onSubmit: (values: {
    id?: string;
    name: string;
    institution: string;
    mask: string;
    kind: string;
    balance: number;
    ifsc?: string;
    currency?: string;
    country?: string;
    swift?: string;
  }) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [institution, setInstitution] = useState(initial?.institution ?? "");
  const [mask, setMask] = useState(initial?.mask ?? "");
  const [ifsc, setIfsc] = useState(initial?.ifsc ?? "");
  const [swift, setSwift] = useState(initial?.swift ?? "");
  const [currency, setCurrency] = useState(initial?.currency ?? "INR");
  const [country, setCountry] = useState(initial?.country ?? "IN");
  const [kind, setKind] = useState(initial?.kind ?? "operating");
  const [balance, setBalance] = useState(initial?.balance ?? 0);
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim() || !institution.trim()) return;
        onSubmit({
          id: initial?.id,
          name,
          institution,
          mask,
          kind,
          balance: Number(balance) || 0,
          ifsc,
          swift,
          currency,
          country,
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Account name">
          <input className={inputClass()} value={name} onChange={(e) => setName(e.target.value)} placeholder="Operating · HDFC" />
        </Field>
        <Field label="Institution">
          <input className={inputClass()} value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="HDFC Bank / Chase" />
        </Field>
        <Field label="Currency">
          <Select
            value={currency}
            onChange={(next) => {
              setCurrency(next);
              if (next === "INR") setCountry("IN");
              if (next === "USD") setCountry("US");
              if (next === "GBP") setCountry("GB");
              if (next === "EUR") setCountry("EU");
              if (next === "SGD") setCountry("SG");
            }}
            options={[
              { value: "INR", label: "INR · India" },
              { value: "USD", label: "USD · United States" },
              { value: "GBP", label: "GBP · United Kingdom" },
              { value: "EUR", label: "EUR · Europe" },
              { value: "SGD", label: "SGD · Singapore" },
            ]}
          />
        </Field>
        <Field label="Country">
          <input className={inputClass()} value={country} onChange={(e) => setCountry(e.target.value.toUpperCase())} placeholder="IN" />
        </Field>
        <Field label="Kind">
          <Select value={kind} onChange={setKind} options={accountKinds.map((item) => ({ value: item, label: item }))} />
        </Field>
        <Field label="Opening balance">
          <NumberInput className={inputClass()} min={0} value={balance} onChange={setBalance} />
        </Field>
        <Field label="Last four / mask">
          <input className={inputClass()} value={mask} onChange={(e) => setMask(e.target.value)} placeholder="4821" />
        </Field>
        <Field label="IFSC" hint="Domestic India routing.">
          <input className={inputClass()} value={ifsc} onChange={(e) => setIfsc(e.target.value)} placeholder="HDFC0001234" />
        </Field>
        <Field label="SWIFT / BIC" hint="International wire routing.">
          <input className={inputClass()} value={swift} onChange={(e) => setSwift(e.target.value.toUpperCase())} placeholder="CHASUS33" />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}

export function AccountDetailPage() {
  const ws = useWorkspace();
  const params = useParams<{ id: string }>();
  const [editOpen, setEditOpen] = useState(false);
  const account = ws.accounts.find((item) => item.id === params.id);
  const ready = usePageReady(2000, `${params.id}-${ws.orgId}`);
  if (!ready) return <PageLoadingSkeleton title={account?.name ?? "Account"} variant="detail" />;
  if (!ws.org) return null;
  if (!account) return <Page title="Account not found" description="It is not in this workspace."><BackLink href="/app/accounts">All accounts</BackLink></Page>;
  const currency = account.currency || "INR";
  const rows = ws.transactions.filter((transaction) => transaction.accountId === account.id);
  return (
    <Page
      eyebrow={account.institution}
      title={account.name}
      description={`${account.kind} · ${currency}${account.country ? ` · ${account.country}` : ""} · mask ${account.mask}${account.ifsc ? ` · IFSC ${account.ifsc}` : ""}${account.swift ? ` · SWIFT ${account.swift}` : ""}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {ws.allow("finance.write") ? (
            <>
              <Button type="button" variant="outline" onClick={() => syncAccount(account.id)}>Sync feed</Button>
              <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>Edit</Button>
              <Button type="button" variant="outline" onClick={() => archiveAccount(account.id)}>Archive</Button>
            </>
          ) : null}
          <BackLink href="/app/accounts">All accounts</BackLink>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Balance" value={money(account.balance, currency)} />
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Currency</p>
          <div className="mt-2"><StatusBadge value={currency} /></div>
        </Card>
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Kind</p>
          <p className="mt-2 font-semibold capitalize text-navy">{account.kind}</p>
        </Card>
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Last synced</p>
          <p className="mt-2 text-sm font-semibold text-navy">
            {account.lastSyncedAt ? formatWhen(account.lastSyncedAt) : "Not synced yet"}
          </p>
        </Card>
      </div>
      <DataTable
        columns={[{ header: "Date" }, { header: "Description" }, { header: "Type" }, { header: "Amount", className: "text-right" }]}
        rows={rows.map((transaction) => [
          formatDate(transaction.date),
          <span key={transaction.id} className="font-semibold text-navy">{transaction.description}</span>,
          <StatusBadge value={transaction.type} />,
          <span className="block text-right"><Money amount={transaction.amount} type={transaction.type} currency={currency} /></span>,
        ])}
        rowHrefs={rows.map((transaction) => `/app/transactions/${transaction.id}`)}
        empty="No movements on this account."
      />
      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit account"
        description="Update institution details. Balance changes should go through transactions."
        className="max-w-2xl"
      >
        <AccountForm
          key={account.id}
          initial={account}
          submitLabel="Save account"
          onCancel={() => setEditOpen(false)}
          onSubmit={(values) => {
            saveAccount({ ...values, id: account.id, balance: account.balance });
            setEditOpen(false);
          }}
        />
      </Dialog>
    </Page>
  );
}

export function TransactionsPage() {
  const ws = useWorkspace();
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const ready = usePageReady(2000, ws.orgId);
  const accountOptions = useMemo(
    () => [{ value: "all", label: "All accounts" }, ...ws.accounts.map((a) => ({ value: a.id, label: a.name }))],
    [ws.accounts],
  );
  const list = useListQuery({
    rows: ws.transactions,
    searchKeys: ["description", "counterparty", "category", "reference"],
    initialFilters: { type: "all", category: "all", accountId: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Transactions" variant="table" />;
  if (!ws.org) return null;

  return (
    <Page
      eyebrow="Finance"
      title="Transactions"
      description="Posted income, expenses, and transfers across connected accounts."
      actions={
        <div className="flex flex-wrap gap-2">
          {ws.allow("finance.write") ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>Add transaction</Button>
          ) : null}
          <Button
            variant="outline"
            onClick={() =>
              downloadText(
                "transactions.csv",
                toCsv([
                  ["Date", "Description", "Account", "Type", "Category", "Counterparty", "Amount"],
                  ...list.filtered.map((transaction) => [
                    transaction.date,
                    transaction.description,
                    accountLabel(ws, transaction.accountId),
                    transaction.type,
                    transaction.category,
                    transaction.counterparty,
                    String(transaction.amount),
                  ]),
                ]),
                "text/csv",
              )
            }
          >
            Export CSV
          </Button>
        </div>
      }
    >
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search description, payee, category, or reference"
        resultCount={list.total}
        filters={[
          {
            id: "type",
            label: "Type",
            asSelect: true,
            options: [
              { value: "all", label: "All types" },
              { value: "income", label: "Income" },
              { value: "expense", label: "Expense" },
              { value: "transfer", label: "Transfer" },
            ],
          },
          {
            id: "category",
            label: "Category",
            asSelect: true,
            options: filterOptionsFromValues(ws.transactions.map((item) => item.category)),
          },
          {
            id: "accountId",
            label: "Account",
            asSelect: true,
            options: accountOptions,
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[
          { header: "Date" },
          { header: "Description" },
          { header: "Account" },
          { header: "Type" },
          { header: "Category" },
          { header: "Counterparty" },
          { header: "Amount", className: "text-right" },
          ...(ws.allow("finance.write") ? [{ header: "", className: "text-right" }] : []),
        ]}
        rows={list.visible.map((transaction) => {
          const cells: ReactNode[] = [
            formatDate(transaction.date),
            <span key={`${transaction.id}-desc`} className="font-semibold text-navy">
              {transaction.description}
            </span>,
            <span key={`${transaction.id}-acct`} className="text-sm text-slate-600">{accountLabel(ws, transaction.accountId)}</span>,
            <StatusBadge value={transaction.type} />,
            transaction.category,
            transaction.counterparty,
            <span key={`${transaction.id}-amt`} className="block text-right">
              <Money
                amount={transaction.amount}
                type={transaction.type}
                currency={ws.accounts.find((account) => account.id === transaction.accountId)?.currency || "INR"}
              />
            </span>,
          ];
          if (ws.allow("finance.write")) {
            cells.push(
              <span key={`${transaction.id}-open`} className="inline-flex h-8 items-center text-sm font-semibold text-teal">
                Open
              </span>,
            );
          }
          return cells;
        })}
        rowHrefs={list.visible.map((transaction) => `/app/transactions/${transaction.id}`)}
        empty="No transactions match."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add transaction"
        description="Creates a posted entry and updates the account balance."
        className="max-w-2xl"
      >
        <TransactionForm
          accounts={ws.accounts}
          submitLabel="Post transaction"
          onCancel={() => setCreateOpen(false)}
          onSubmit={(values) => {
            const id = saveTransaction(values);
            setCreateOpen(false);
            if (id) router.push(`/app/transactions/${id}`);
          }}
        />
      </Dialog>
    </Page>
  );
}

function TransactionForm({
  initial,
  accounts,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: {
    id?: string;
    accountId: string;
    date: string;
    description: string;
    type: "income" | "expense" | "transfer";
    amount: number;
    category: string;
    counterparty: string;
    reference?: string;
    notes?: string;
  };
  accounts: { id: string; name: string }[];
  submitLabel: string;
  onSubmit: (values: NonNullable<typeof initial> & { accountId: string; date: string; description: string; type: "income" | "expense" | "transfer"; amount: number; category: string; counterparty: string }) => void;
  onCancel?: () => void;
}) {
  const [accountId, setAccountId] = useState(initial?.accountId ?? accounts[0]?.id ?? "");
  const [date, setDate] = useState(initialFormDate(initial?.date));
  const [description, setDescription] = useState(initial?.description ?? "");
  const [type, setType] = useState<"income" | "expense" | "transfer">(initial?.type ?? "expense");
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [category, setCategory] = useState(initial?.category ?? "Operations");
  const [counterparty, setCounterparty] = useState(initial?.counterparty ?? "");
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!accountId || !description.trim() || amount <= 0) return;
        onSubmit({ id: initial?.id, accountId, date, description, type, amount, category, counterparty, reference, notes });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Account">
          <Select value={accountId} onChange={setAccountId} options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
        </Field>
        <Field label="Date">
          <DateInput value={date} onChange={setDate} />
        </Field>
        <Field label="Type">
          <Select value={type} onChange={(v) => setType(v as typeof type)} options={transactionTypes.map((t) => ({ value: t.value, label: t.label }))} />
        </Field>
        <Field label="Amount">
          <NumberInput className={inputClass()} min={0} allowDecimal value={amount} onChange={setAmount} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <input className={inputClass()} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
        </div>
        <Field label="Category">
          <Select value={category} onChange={setCategory} options={categories} />
        </Field>
        <Field label="Counterparty">
          <input className={inputClass()} value={counterparty} onChange={(e) => setCounterparty(e.target.value)} />
        </Field>
        <Field label="Reference">
          <input className={inputClass()} value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label="Notes">
          <input className={inputClass()} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {onCancel ? <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button> : null}
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}

export function TransactionDetailPage() {
  const ws = useWorkspace();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const transaction = ws.transactions.find((item) => item.id === params.id);
  const ready = usePageReady(2000, `${params.id}-${ws.orgId}`);
  if (!ready) return <PageLoadingSkeleton title={transaction?.description ?? "Transaction"} variant="detail" />;
  if (!ws.org) return null;
  if (!transaction) return <Page title="Transaction not found"><BackLink href="/app/transactions">All transactions</BackLink></Page>;
  const account = ws.accounts.find((item) => item.id === transaction.accountId);
  const canWrite = ws.allow("finance.write");
  const linkedExpense =
    transaction.sourceType === "expense" && transaction.sourceId
      ? ws.expenses.find((e) => e.id === transaction.sourceId)
      : undefined;
  const linkedPayment =
    transaction.sourceType === "payment" && transaction.sourceId
      ? ws.payments.find((p) => p.id === transaction.sourceId)
      : undefined;
  const linkedInvoice = linkedPayment
    ? ws.invoices.find((inv) => inv.id === linkedPayment.invoiceId)
    : undefined;
  return (
    <Page
      eyebrow={formatDate(transaction.date)}
      title={transaction.description}
      actions={
        <div className="flex flex-wrap gap-2">
          {canWrite ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                archiveTransaction(transaction.id);
                router.push("/app/transactions");
              }}
            >
              Archive
            </Button>
          ) : null}
          <BackLink href="/app/transactions">All transactions</BackLink>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Amount" value={money(transaction.amount, account?.currency || "INR")} />
        <Card><p className="text-xs uppercase text-slate-500">Type</p><div className="mt-2"><StatusBadge value={transaction.type} /></div></Card>
        <Card>
          <p className="text-xs uppercase text-slate-500">Account</p>
          <p className="mt-2 font-semibold text-navy">
            {account ? `${account.institution} · ${account.currency || "INR"} · ${account.mask}` : "—"}
          </p>
        </Card>
      </div>
      {linkedExpense || linkedPayment ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-teal/25 bg-teal/5">
          <div className="flex items-center gap-2.5 text-sm">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-teal ring-1 ring-teal/20">
              <Link2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-navy">
                {linkedExpense
                  ? `Linked to Expense: ${linkedExpense.merchant}`
                  : linkedInvoice
                    ? `Linked to Invoice payment: ${linkedInvoice.number}`
                    : "Linked to Payment"}
              </p>
              <p className="text-xs text-muted">
                {linkedExpense
                  ? `${linkedExpense.category} · ${inr(linkedExpense.amount)} · Submitted by ${linkedExpense.submittedBy}`
                  : linkedPayment
                    ? `${linkedPayment.method} · ${inr(linkedPayment.amount)} · ${formatDate(linkedPayment.date)}`
                    : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {linkedExpense ? (
              <BackLink href={`/app/expenses/${linkedExpense.id}`}>View expense</BackLink>
            ) : linkedInvoice ? (
              <BackLink href={`/app/invoices/${linkedInvoice.id}`}>View invoice</BackLink>
            ) : null}
            {canWrite ? (
              <Button
                type="button"
                variant="outline"
                className="h-9 px-3"
                onClick={() => unlinkTransaction(transaction.id)}
              >
                <Unlink className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Unlink
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}
      <Card>
        {canWrite ? (
          <TransactionForm
            key={transaction.id}
            initial={{
              id: transaction.id,
              accountId: transaction.accountId,
              date: transaction.date,
              description: transaction.description,
              type: transaction.type,
              amount: transaction.amount,
              category: transaction.category,
              counterparty: transaction.counterparty,
              reference: transaction.reference,
              notes: transaction.notes,
            }}
            accounts={ws.accounts}
            submitLabel="Save changes"
            onSubmit={(values) => {
              const id = saveTransaction(values);
              if (id) router.push("/app/transactions");
            }}
          />
        ) : (
          <>
            <p className="text-sm text-slate-600">Counterparty: {transaction.counterparty}</p>
            {transaction.reference ? <p className="mt-1 text-sm text-slate-600">Reference: {transaction.reference}</p> : null}
            {transaction.notes ? <p className="mt-1 text-sm text-slate-600">Notes: {transaction.notes}</p> : null}
            <div className="mt-4">
              <Field label="Category">
                <Select
                  value={transaction.category}
                  disabled
                  onChange={(next) => categorizeTransaction(transaction.id, next)}
                  options={categories}
                />
              </Field>
            </div>
            <p className="mt-2 text-xs text-slate-500">Your role can view this record, not edit it.</p>
          </>
        )}
      </Card>
    </Page>
  );
}

export function CashFlowPage() {
  const ws = useWorkspace();
  const currentMonth = getDemoMonth();
  const [asOfMonth, setAsOfMonth] = useState(currentMonth);
  const ready = usePageReady(2000, `${ws.orgId}-${asOfMonth}`);

  const selectableMonths = useMemo(() => {
    // Look-back options from Jan of prior year through the live current month only (no future).
    const earliest = `${Number(currentMonth.slice(0, 4)) - 1}-01`;
    return monthKeysBetween(earliest, currentMonth);
  }, [currentMonth]);

  const safeAsOf = asOfMonth > currentMonth ? currentMonth : asOfMonth;

  const flow = useMemo(
    () => (ws.org ? trailingFlow(ws.transactions, safeAsOf, 11) : []),
    [ws.org, ws.transactions, safeAsOf],
  );
  const latest = flow.at(-1);
  const windowStart = flow[0]?.label;
  const windowEnd = latest?.label;

  if (!ready) return <PageLoadingSkeleton title="Cash flow" variant="bars" />;
  if (!ws.org) return null;

  return (
    <Page
      eyebrow="Finance"
      title="Cash flow"
      description="Last 11 months of booked inflow and outflow through the selected month. Future months cannot be selected."
      actions={
        <div className="flex flex-wrap items-end gap-3">
          <Field label="As of month">
            <Select
              className="min-w-[180px]"
              value={safeAsOf}
              onChange={(next) => {
                if (next > currentMonth) {
                  setAsOfMonth(currentMonth);
                  return;
                }
                setAsOfMonth(next);
              }}
              options={selectableMonths.map((month) => ({
                value: month,
                label: monthLongLabel(month),
              }))}
            />
          </Field>
          {safeAsOf !== currentMonth ? (
            <Button type="button" variant="outline" onClick={() => setAsOfMonth(currentMonth)}>
              Jump to {monthShortLabel(currentMonth)}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            disabled={safeAsOf <= selectableMonths[0]}
            onClick={() => setAsOfMonth(shiftMonth(safeAsOf, -1))}
          >
            Previous month
          </Button>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={`In · ${latest?.label ?? "This month"}`} value={inr(latest?.income ?? 0)} tone="good" />
        <Stat label={`Out · ${latest?.label ?? "This month"}`} value={inr(latest?.expense ?? 0)} />
        <Stat
          label={`Net · ${latest?.label ?? "This month"}`}
          value={inr((latest?.income ?? 0) - (latest?.expense ?? 0))}
          tone={(latest?.income ?? 0) - (latest?.expense ?? 0) >= 0 ? "good" : "bad"}
        />
      </div>
      <Card className="overflow-visible p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
          <p className="text-sm font-semibold text-navy">Monthly collections</p>
          <p className="text-xs text-muted">
            Showing {flow.length} months · {windowStart} → {windowEnd}
          </p>
        </div>
        <div className="overflow-visible p-4 sm:p-5">
          <Bars
            rows={flow.map((row) => ({
              label: row.label,
              primary: row.income,
              secondary: row.expense,
            }))}
            primaryLabel="In"
            secondaryLabel="Out"
          />
        </div>
      </Card>
    </Page>
  );
}

export function ExpensesPage() {
  const ws = useWorkspace();
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.expenses,
    searchKeys: ["merchant", "submittedBy", "category", "note", "receiptName"],
    initialFilters: { status: "all", category: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Expenses" variant="table" />;
  if (!ws.org) return null;
  return (
    <Page
      eyebrow="Finance"
      title="Expenses"
      description="Employee claims with receipt, category, and approval workflow."
      actions={
        ws.allow("finance.write") ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>Submit expense</Button>
        ) : null
      }
    >
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search merchant, submitter, note, or receipt"
        resultCount={list.total}
        filters={[
          {
            id: "status",
            label: "Status",
            asSelect: true,
            options: [
              { value: "all", label: "All statuses" },
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
            ],
          },
          {
            id: "category",
            label: "Category",
            asSelect: true,
            options: filterOptionsFromValues(ws.expenses.map((item) => item.category)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[
          { header: "Date" },
          { header: "Merchant" },
          { header: "Category" },
          { header: "By" },
          { header: "Status" },
          { header: "Receipt" },
          { header: "Amount", className: "text-right" },
        ]}
        rows={list.visible.map((expense) => [
          formatDate(expense.date),
          <span key={expense.id} className="font-semibold text-navy">{expense.merchant}</span>,
          expense.category,
          expense.submittedBy,
          <StatusBadge value={expense.status} />,
          <span className="text-xs text-slate-500">{expense.receiptName}</span>,
          <span className="block text-right tabular-nums">{inr(expense.amount)}</span>,
        ])}
        rowHrefs={list.visible.map((expense) => `/app/expenses/${expense.id}`)}
        empty="No expense claims."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Submit expense"
        description="Pending claims route to approvers with expense.approve access."
        className="max-w-2xl"
      >
        <ExpenseForm
          accounts={ws.accounts}
          submitLabel="Submit claim"
          onCancel={() => setCreateOpen(false)}
          onSubmit={(values) => {
            const id = saveExpense(values);
            setCreateOpen(false);
            if (id) router.push(`/app/expenses/${id}`);
          }}
        />
      </Dialog>
    </Page>
  );
}

const RECEIPT_MAX_BYTES = 2 * 1024 * 1024;
const paymentModeOptions = [
  { value: "reimburse", label: "Personal · Reimburse later" },
  { value: "bank", label: "Company Bank / Card" },
  { value: "cash", label: "Cash (Petty Cash)" },
] as const;

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ExpenseForm({
  initial,
  accounts,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: {
    merchant: string;
    category: string;
    amount: number;
    date: string;
    note: string;
    receiptName?: string;
    receiptDataUrl?: string;
    receiptMime?: string;
    paymentMethod?: "bank" | "cash" | "reimburse";
    accountId?: string;
    reference?: string;
  };
  accounts: BankAccount[];
  submitLabel: string;
  onSubmit: (values: {
    merchant: string;
    category: string;
    amount: number;
    date: string;
    note: string;
    receiptName?: string;
    receiptDataUrl?: string;
    receiptMime?: string;
    paymentMethod?: "bank" | "cash" | "reimburse";
    accountId?: string;
    reference?: string;
  }) => void;
  onCancel?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [merchant, setMerchant] = useState(initial?.merchant ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Operations");
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [date, setDate] = useState(initialFormDate(initial?.date));
  const [note, setNote] = useState(initial?.note ?? "");
  const [paymentMethod, setPaymentMethod] = useState<"bank" | "cash" | "reimburse">(initial?.paymentMethod ?? "reimburse");
  const [accountId, setAccountId] = useState(initial?.accountId ?? "");
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [receiptName, setReceiptName] = useState(initial?.receiptName ?? "");
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | undefined>(initial?.receiptDataUrl);
  const [receiptMime, setReceiptMime] = useState<string | undefined>(initial?.receiptMime);
  const [receiptSize, setReceiptSize] = useState<number | null>(null);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const matchingAccounts = useMemo(() => {
    if (paymentMethod === "cash") return accounts.filter((a) => a.kind === "cash");
    if (paymentMethod === "bank") return accounts.filter((a) => a.kind !== "cash");
    return [];
  }, [accounts, paymentMethod]);

  const effectiveAccountId =
    matchingAccounts.some((a) => a.id === accountId) ? accountId : (matchingAccounts[0]?.id ?? "");

  function attachReceipt(file: File | null | undefined) {
    if (!file) return;
    const allowedMimes = new Set(["application/pdf", "image/png", "image/jpeg"]);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const allowedExts = new Set(["pdf", "png", "jpg", "jpeg"]);
    if (!allowedExts.has(ext) || (file.type && !allowedMimes.has(file.type))) {
      setReceiptError("Only PDF, PNG, or JPG files are allowed.");
      setReceiptName("");
      setReceiptDataUrl(undefined);
      setReceiptMime(undefined);
      setReceiptSize(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > RECEIPT_MAX_BYTES) {
      setReceiptError("Receipt must be 2 MB or smaller. The file was not attached.");
      setReceiptName("");
      setReceiptDataUrl(undefined);
      setReceiptMime(undefined);
      setReceiptSize(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    const inferredMime =
      file.type || (ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : "image/jpeg");
    setReceiptError(null);
    setReceiptName(file.name);
    setReceiptMime(inferredMime);
    setReceiptSize(file.size);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setReceiptDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function clearReceipt() {
    setReceiptName("");
    setReceiptDataUrl(undefined);
    setReceiptMime(undefined);
    setReceiptSize(null);
    setReceiptError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const noteWords = note.trim() ? note.trim().split(/\s+/).length : 0;
  const noteTooLong = noteWords > 200;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!merchant.trim() || amount <= 0) return;
        if (receiptError || noteTooLong) return;
        onSubmit({
          merchant,
          category,
          amount,
          date,
          note,
          receiptName: receiptName.trim() || "receipt.pdf",
          receiptDataUrl,
          receiptMime,
          paymentMethod,
          accountId: paymentMethod === "reimburse" ? undefined : effectiveAccountId || undefined,
          reference: reference.trim() || undefined,
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Merchant">
            <input className={inputClass()} value={merchant} onChange={(e) => setMerchant(e.target.value)} />
          </Field>
        </div>
        <Field label="Category">
          <Select value={category} onChange={setCategory} options={categories} />
        </Field>
        <Field label="Amount">
          <NumberInput className={inputClass()} min={0} value={amount} onChange={setAmount} />
        </Field>
        <Field label="Date">
          <DateInput value={date} onChange={setDate} />
        </Field>
        <Field label="Paid via">
          <Select
            value={paymentMethod}
            onChange={(value) => setPaymentMethod(value as "bank" | "cash" | "reimburse")}
            options={paymentModeOptions.map((o) => ({ value: o.value, label: o.label }))}
          />
        </Field>
        {paymentMethod !== "reimburse" && matchingAccounts.length > 0 ? (
          <Field label={paymentMethod === "cash" ? "Cash drawer" : "Company account"}>
            <Select
              value={effectiveAccountId}
              onChange={setAccountId}
              options={matchingAccounts.map((a) => ({
                value: a.id,
                label: `${a.name} · ${a.institution}`,
              }))}
            />
          </Field>
        ) : null}
        {paymentMethod === "bank" ? (
          <Field label="UTR / Reference #" hint="Optional — helps Finance auto-match the bank debit privately.">
            <input
              className={inputClass()}
              placeholder="e.g. UTR30091"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </Field>
        ) : null}
        <div className="sm:col-span-2">
          <Field label="Receipt" hint="Strictly PDF, PNG, or JPG up to 2 MB (previewable locally in demo).">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              className="sr-only"
              onChange={(event) => attachReceipt(event.target.files?.[0])}
            />
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragOver(false);
                attachReceipt(event.dataTransfer.files?.[0]);
              }}
              className={`rounded-2xl border border-dashed px-4 py-5 transition ${
                dragOver ? "border-teal bg-teal/5" : "border-line bg-mist/40 hover:border-teal/50 hover:bg-white"
              }`}
            >
              {receiptName ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-teal ring-1 ring-line">
                      <Paperclip className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-navy">{receiptName}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {receiptSize != null ? `${formatFileSize(receiptSize)} · ` : ""}
                        {receiptDataUrl ? "Ready to preview" : "Name saved with this claim"}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white hover:text-navy"
                      aria-label="Remove receipt"
                      onClick={(event) => {
                        event.stopPropagation();
                        clearReceipt();
                      }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {receiptDataUrl && receiptMime?.startsWith("image/") ? (
                    <div
                      className="overflow-hidden rounded-xl border border-line bg-white p-2"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <img
                        src={receiptDataUrl}
                        alt={receiptName}
                        className="max-h-40 w-full rounded-lg object-contain"
                      />
                    </div>
                  ) : receiptDataUrl && receiptMime === "application/pdf" ? (
                    <div
                      className="overflow-hidden rounded-xl border border-line bg-white"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <iframe
                        src={receiptDataUrl}
                        title={receiptName}
                        className="h-44 w-full"
                      />
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-teal ring-1 ring-line">
                    <FileUp className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-navy">Drop receipt here or browse</p>
                  <p className="mt-1 text-xs text-muted">PDF, PNG, JPG up to 2 MB</p>
                </div>
              )}
            </div>
            {receiptError ? <p className="mt-2 text-xs text-rose-600">{receiptError}</p> : null}
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field
            label="Note"
            hint={`${noteWords} / 200 words`}
            error={noteTooLong ? "Note must be 200 words or fewer." : undefined}
          >
            <textarea
              className={`${inputClass(noteTooLong ? "error" : undefined)} h-20 py-2`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {onCancel ? <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button> : null}
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}

function dayDiff(a: string, b: string) {
  const ta = new Date(`${a}T00:00:00Z`).getTime();
  const tb = new Date(`${b}T00:00:00Z`).getTime();
  if (Number.isNaN(ta) || Number.isNaN(tb)) return 999;
  return Math.abs(Math.round((ta - tb) / 86_400_000));
}

export function ExpenseDetailPage() {
  const ws = useWorkspace();
  const params = useParams<{ id: string }>();
  const expense = ws.expenses.find((item) => item.id === params.id);
  const ready = usePageReady(2000, `${params.id}-${ws.orgId}`);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [receiptPreviewOpen, setReceiptPreviewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  if (!ready) return <PageLoadingSkeleton title="Expense" variant="form" />;
  if (!ws.org) return null;
  if (!expense) return <Page title="Expense not found"><BackLink href="/app/expenses">All expenses</BackLink></Page>;

  const linkedTx = expense.transactionId
    ? ws.transactions.find((t) => t.id === expense.transactionId)
    : undefined;
  const linkedAccount = ws.accounts.find((a) => a.id === (linkedTx?.accountId ?? expense.accountId));
  const defaultAccountId =
    selectedAccountId ||
    expense.accountId ||
    (expense.paymentMethod === "cash"
      ? ws.accounts.find((a) => a.kind === "cash")?.id
      : ws.accounts.find((a) => a.kind === "operating")?.id) ||
    ws.accounts[0]?.id ||
    "";

  const canApprove = ws.allow("expense.approve");
  const canWrite = ws.allow("finance.write");

  // Privacy-safe smart matches: ONLY unlinked debit transactions with exact same amount
  // within ±7 days (or matching UTR/reference) — never exposes the full bank statement.
  const smartMatches =
    !linkedTx && (canApprove || canWrite)
      ? ws.transactions.filter((tx) => {
          if (tx.type !== "expense" || tx.sourceId) return false;
          if (tx.amount !== expense.amount) return false;
          const refMatch =
            Boolean(expense.reference) &&
            Boolean(tx.reference) &&
            expense.reference!.trim().toLowerCase() === tx.reference!.trim().toLowerCase();
          return refMatch || dayDiff(tx.date, expense.date) <= 7;
        })
      : [];

  const modeLabel =
    expense.paymentMethod === "cash"
      ? "Cash (Petty Cash)"
      : expense.paymentMethod === "bank"
        ? "Company Bank / Card"
        : "Personal · Reimburse later";

  const fileExt = expense.receiptName.split(".").pop()?.toUpperCase() || "FILE";
  const ledgerImpactLabel =
    expense.status === "approved"
      ? "Posted to ledger"
      : expense.status === "rejected"
        ? "No ledger impact"
        : "Not yet posted";

  return (
    <Page
      eyebrow={expense.category}
      title={expense.merchant}
      description={`Submitted by ${expense.submittedBy} · ${formatDate(expense.date)}`}
      actions={
        canWrite ? (
          <div className="flex items-center gap-2">
            {expense.status === "pending" ? (
              <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => archiveExpense(expense.id)}>
              Archive
            </Button>
          </div>
        ) : null
      }
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left main column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Executive Expense Summary Card */}
          <Card className="overflow-hidden p-0">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line/80 bg-[linear-gradient(180deg,#f8fbfc_0%,#ffffff_100%)] px-5 py-5 sm:px-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Claim amount
                </p>
                <p className="mt-1 font-display text-3xl font-bold tracking-tight text-navy tabular-nums sm:text-4xl">
                  {inr(expense.amount)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <StatusBadge value={expense.status} />
                <span className="text-xs text-muted">{modeLabel}</span>
              </div>
            </div>

            <div className="grid gap-3 p-5 sm:grid-cols-2 sm:px-6">
              <div className="rounded-xl border border-line/70 bg-mist/40 px-3.5 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Submitted by</p>
                <p className="mt-1 text-sm font-semibold text-navy">{expense.submittedBy}</p>
              </div>
              <div className="rounded-xl border border-line/70 bg-mist/40 px-3.5 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Expense date</p>
                <p className="mt-1 text-sm font-semibold text-navy tabular-nums">{formatDate(expense.date)}</p>
              </div>
              <div className="rounded-xl border border-line/70 bg-mist/40 px-3.5 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Account</p>
                <p className="mt-1 truncate text-sm font-semibold text-navy">
                  {linkedAccount ? `${linkedAccount.name} · ${linkedAccount.institution}` : "Assigned at approval"}
                </p>
              </div>
              <div className="rounded-xl border border-line/70 bg-mist/40 px-3.5 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Reference</p>
                <p className="mt-1 truncate font-mono text-xs font-medium text-navy">
                  {expense.reference || "—"}
                </p>
              </div>
            </div>

            <div className="border-t border-line/80 px-5 py-4 sm:px-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Note</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {expense.note || <span className="italic text-slate-400">No note provided with this claim.</span>}
              </p>
            </div>
          </Card>

          {/* Approval, Reconciliation & Ledger Settlement Card */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-navy">
                  {expense.status === "pending" ? "Approval & settlement" : "Ledger settlement"}
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  {expense.status === "pending"
                    ? "Approving posts a debit to the selected account and locks this claim."
                    : expense.status === "approved"
                      ? "This claim has been approved and settled."
                      : "This claim was rejected and has no ledger impact."}
                </p>
              </div>
              {linkedTx ? (
                <BackLink href={`/app/transactions/${linkedTx.id}`}>View linked transaction</BackLink>
              ) : null}
            </div>

            {linkedTx ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal/25 bg-teal/5 px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-navy">
                  <Link2 className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                  Linked to ledger debit: {linkedTx.description} ({inr(linkedTx.amount)} on {formatDate(linkedTx.date)})
                </span>
              </div>
            ) : null}

            {smartMatches.length > 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                  Matching bank/cash debit found ({smartMatches.length})
                </p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Only exact-amount ({inr(expense.amount)}) unlinked debits near this date are shown to protect bank privacy.
                </p>
                <div className="mt-3 space-y-2">
                  {smartMatches.map((tx) => {
                    const txAcc = ws.accounts.find((a) => a.id === tx.accountId);
                    return (
                      <div
                        key={tx.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-navy">{tx.description}</p>
                          <p className="text-xs text-muted">
                            {txAcc ? `${txAcc.institution} · ${txAcc.name}` : "Account"} · {formatDate(tx.date)}
                            {tx.reference ? ` · Ref ${tx.reference}` : ""}
                          </p>
                        </div>
                        {expense.status === "pending" && canApprove ? (
                          <Button
                            type="button"
                            className="h-9 px-3 text-xs"
                            onClick={() => setExpenseStatus(expense.id, "approved", { transactionId: tx.id })}
                          >
                            Approve &amp; link this debit
                          </Button>
                        ) : canWrite ? (
                          <Button
                            type="button"
                            variant="outline"
                            className="h-9 px-3 text-xs"
                            onClick={() => linkExpenseToTransaction(expense.id, tx.id)}
                          >
                            Link this debit
                          </Button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {expense.status === "pending" && canApprove ? (
              <div className="flex flex-wrap items-end gap-3 border-t border-line/80 pt-4">
                <div className="min-w-[240px] flex-1">
                  <Field label="Pay / post from account">
                    <Select
                      value={defaultAccountId}
                      onChange={setSelectedAccountId}
                      options={ws.accounts.map((a) => ({
                        value: a.id,
                        label: `${a.name} · ${a.institution} (${inr(a.balance)})`,
                      }))}
                    />
                  </Field>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => setExpenseStatus(expense.id, "approved", { accountId: defaultAccountId })}>
                    Approve &amp; post debit
                  </Button>
                  <Button
                    variant="outline"
                    className="border-rose-200 text-rose-700 hover:bg-rose-50"
                    onClick={() => setExpenseStatus(expense.id, "rejected")}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ) : null}

            {expense.status === "pending" && !canApprove ? (
              <p className="rounded-xl bg-mist/60 px-3.5 py-2.5 text-xs text-slate-600">
                Awaiting approval from a finance manager, admin, or owner.
              </p>
            ) : null}
          </Card>
        </div>

        {/* Right sidebar column */}
        <div className="space-y-5 lg:col-span-4">
          {/* Receipt & Document Card */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Receipt</p>
              <span className="rounded-md bg-mist px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                {fileExt}
              </span>
            </div>

            {expense.receiptDataUrl && expense.receiptMime?.startsWith("image/") ? (
              <button
                type="button"
                onClick={() => setReceiptPreviewOpen(true)}
                className="group relative block w-full overflow-hidden rounded-xl border border-line bg-mist/40 p-2 text-left transition hover:border-teal/50"
              >
                <img
                  src={expense.receiptDataUrl}
                  alt={expense.receiptName}
                  className="max-h-48 w-full rounded-lg object-contain transition group-hover:scale-[1.01]"
                />
              </button>
            ) : expense.receiptDataUrl ? (
              <div className="overflow-hidden rounded-xl border border-line bg-mist/30">
                <iframe
                  src={expense.receiptDataUrl}
                  title={expense.receiptName}
                  className="h-44 w-full bg-white"
                />
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-line/80 bg-mist/40 px-3.5 py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-teal ring-1 ring-line">
                  <Paperclip className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-navy">{expense.receiptName}</p>
                  <p className="text-xs text-muted">Demo record · filename only</p>
                </div>
              </div>
            )}

            {expense.receiptDataUrl ? (
              <div className="space-y-2">
                <p className="truncate text-xs font-medium text-slate-600" title={expense.receiptName}>
                  {expense.receiptName}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setReceiptPreviewOpen(true)}
                >
                  Open full preview
                </Button>
              </div>
            ) : null}
          </Card>

          {/* Policy & Audit Summary Card */}
          <Card className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Claim details</p>
            <dl className="divide-y divide-line/80 text-xs">
              <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                <dt className="text-muted">Category</dt>
                <dd className="font-semibold text-navy">{expense.category}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">Ledger impact</dt>
                <dd className="font-semibold text-navy">{ledgerImpactLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
                <dt className="text-muted">Editability</dt>
                <dd className="font-semibold text-navy">
                  {expense.status === "pending" ? "Editable" : "Locked"}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
      <Dialog
        open={editOpen && expense.status === "pending"}
        onClose={() => setEditOpen(false)}
        title="Edit expense"
        description="Pending claims can be edited until they are approved."
        className="max-w-2xl"
      >
        <ExpenseForm
          initial={{
            merchant: expense.merchant,
            category: expense.category,
            amount: expense.amount,
            date: expense.date,
            note: expense.note,
            receiptName: expense.receiptName,
            receiptDataUrl: expense.receiptDataUrl,
            receiptMime: expense.receiptMime,
            paymentMethod: expense.paymentMethod,
            accountId: expense.accountId,
            reference: expense.reference,
          }}
          accounts={ws.accounts}
          submitLabel="Save changes"
          onCancel={() => setEditOpen(false)}
          onSubmit={(values) => {
            saveExpense({ id: expense.id, ...values });
            setEditOpen(false);
          }}
        />
      </Dialog>
      {expense.receiptDataUrl ? (
        <Dialog
          open={receiptPreviewOpen}
          onClose={() => setReceiptPreviewOpen(false)}
          title={expense.receiptName}
          description="Local demo receipt preview"
          className="max-w-3xl"
        >
          {expense.receiptMime?.startsWith("image/") ? (
            <div className="flex justify-center rounded-xl border border-line bg-mist/40 p-3">
              <img
                src={expense.receiptDataUrl}
                alt={expense.receiptName}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            </div>
          ) : (
            <iframe
              src={expense.receiptDataUrl}
              title={expense.receiptName}
              className="h-[70vh] w-full rounded-xl border border-line bg-white"
            />
          )}
        </Dialog>
      ) : null}
    </Page>
  );
}

function useLiveMonthLabel() {
  const [label, setLabel] = useState(() => monthLongLabel(getDemoMonth()));
  useEffect(() => {
    const sync = () => setLabel(monthLongLabel(getDemoMonth()));
    sync();
    const id = window.setInterval(sync, 60_000);
    window.addEventListener("focus", sync);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", sync);
    };
  }, []);
  return label;
}

export function BudgetsPage() {
  const ws = useWorkspace();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const monthLabel = useLiveMonthLabel();
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.budgets,
    searchKeys: ["name", "category", "period"],
    initialFilters: { period: "all", category: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Budgets" variant="cards" />;
  if (!ws.org) return null;
  return (
    <Page
      eyebrow="Finance"
      title="Budgets"
      description={`Category limits for ${monthLabel}, measured against booked expenses.`}
      actions={
        ws.allow("finance.write") ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            Add budget
          </Button>
        ) : null
      }
    >
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search budgets or categories"
        resultCount={list.total}
        filters={[
          {
            id: "period",
            options: filterOptionsFromValues(ws.budgets.map((item) => item.period)),
          },
          {
            id: "category",
            label: "Category",
            asSelect: true,
            options: filterOptionsFromValues(ws.budgets.map((item) => item.category)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <div className="grid gap-3 md:grid-cols-2">
        {list.visible.map((budget) => {
          const spent = budgetSpent(ws.transactions, budget.category, budget.period);
          const ratio = Math.min(100, Math.round((spent / Math.max(budget.limit, 1)) * 100));
          return (
            <div key={budget.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/app/budgets/${budget.id}`} className="min-w-0 hover:text-teal">
                  <p className="font-semibold text-navy">{budget.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{budget.category}</p>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm tabular-nums text-slate-500">{ratio}%</span>
                  {ws.allow("finance.write") ? (
                    <>
                      <Button type="button" variant="outline" className="h-9 px-3" onClick={() => setEditing(budget)}>
                        Edit
                      </Button>
                      <Button type="button" variant="outline" className="h-9 px-3" onClick={() => archiveBudget(budget.id)}>
                        Archive
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
              <Link href={`/app/budgets/${budget.id}`} className="mt-3 block">
                <div className="h-2 overflow-hidden rounded-full bg-mist">
                  <div className={`h-full rounded-full ${ratio >= 90 ? "bg-rose-500" : "bg-teal"}`} style={{ width: `${ratio}%` }} />
                </div>
                <p className="mt-2 text-xs text-slate-500">{inr(spent)} of {inr(budget.limit)}</p>
              </Link>
            </div>
          );
        })}
      </div>
      {!list.total ? <Card><p className="text-sm text-slate-500">No budgets match these filters.</p></Card> : null}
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

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Add budget" description="Create a category limit for this workspace.">
        <BudgetForm
          categories={categories}
          submitLabel="Create budget"
          onCancel={() => setCreateOpen(false)}
          onSubmit={(values) => {
            saveBudget(values);
            setCreateOpen(false);
          }}
        />
      </Dialog>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit budget" description="Update the name, category, or monthly limit.">
        {editing ? (
          <BudgetForm
            key={editing.id}
            initial={{ name: editing.name, category: editing.category, limit: editing.limit }}
            categories={categories}
            submitLabel="Save changes"
            onCancel={() => setEditing(null)}
            onSubmit={(values) => {
              saveBudget({ id: editing.id, ...values });
              setEditing(null);
            }}
          />
        ) : null}
      </Dialog>
    </Page>
  );
}

export function BudgetDetailPage() {
  const ws = useWorkspace();
  const params = useParams<{ id: string }>();
  const [editOpen, setEditOpen] = useState(false);
  const monthLabel = useLiveMonthLabel();
  const budget = ws.budgets.find((item) => item.id === params.id);
  const ready = usePageReady(2000, `${params.id}-${ws.orgId}`);
  if (!ready) return <PageLoadingSkeleton title={budget?.name ?? "Budget"} variant="cards" />;
  if (!ws.org) return null;
  if (!budget) return <Page title="Budget not found"><BackLink href="/app/budgets">All budgets</BackLink></Page>;
  const spent = budgetSpent(ws.transactions, budget.category, budget.period);
  const periodMonths = budgetPeriodMonths(budget.period);
  const history = ws.transactions.filter(
    (transaction) =>
      transaction.type === "expense" &&
      transaction.category === budget.category &&
      periodMonths.some((month) => transaction.date.startsWith(month)),
  );
  return (
    <Page
      eyebrow={budget.period}
      title={budget.name}
      description={`${budget.category} · limit ${inr(budget.limit)} · ${monthLabel}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {ws.allow("finance.write") ? (
            <>
              <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>Edit</Button>
              <Button type="button" variant="outline" onClick={() => archiveBudget(budget.id)}>Archive</Button>
            </>
          ) : null}
          <BackLink href="/app/budgets">All budgets</BackLink>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label={`Spent · ${monthLabel}`} value={inr(spent)} />
        <Stat label="Left" value={inr(Math.max(0, budget.limit - spent))} />
      </div>
      <DataTable
        columns={[{ header: "Date" }, { header: "Description" }, { header: "Amount", className: "text-right" }]}
        rows={history.map((transaction) => [
          formatDate(transaction.date),
          transaction.description,
          <span className="block text-right">{inr(transaction.amount)}</span>,
        ])}
        empty="No spend in this category."
      />
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit budget" description="Update the name, category, or limit.">
        <BudgetForm
          key={budget.id}
          initial={{ name: budget.name, category: budget.category, limit: budget.limit }}
          categories={categories}
          submitLabel="Save changes"
          onCancel={() => setEditOpen(false)}
          onSubmit={(values) => {
            saveBudget({ id: budget.id, ...values });
            setEditOpen(false);
          }}
        />
      </Dialog>
    </Page>
  );
}

export function RevenuePage() {
  const ws = useWorkspace();
  const year = Number(getDemoMonth().slice(0, 4));
  const [page, setPage] = useState(1);
  const ready = usePageReady(2000, `${ws.orgId}-${year}`);
  const pageSize = 4;
  const flow = useMemo(() => (ws.org ? yearlyFlow(ws.transactions, year) : []), [ws.org, ws.transactions, year]);
  const pageCount = Math.max(1, Math.ceil(flow.length / pageSize));
  const visible = flow.slice((page - 1) * pageSize, page * pageSize);
  const current = flow.find((row) => row.month === getDemoMonth()) ?? flow.at(-1);
  if (!ready) return <PageLoadingSkeleton title="Revenue" variant="bars" />;
  if (!ws.org) return null;
  return (
    <Page eyebrow="Finance" title="Revenue" description={`Recognized income and collections across ${year}. MRR reflects active monthly schedules.`}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="MRR" value={inr(ws.metrics.mrr)} hint="Active monthly schedules" />
        <Stat label="ARR" value={inr(ws.metrics.arr)} />
        <Stat label={`Collected · ${current?.label ?? monthShortLabel(getDemoMonth())}`} value={inr(ws.metrics.inflow)} tone="good" />
      </div>
      <Card className="overflow-hidden p-0">
        <div className="p-4 sm:p-5">
          <h2 className="font-display text-lg font-bold text-navy">Collected by month</h2>
          <div className="mt-4">
            <Bars rows={visible.map((row) => ({ label: row.label, primary: row.income }))} primaryLabel="Collected" />
          </div>
        </div>
        <Pagination page={page} pageCount={pageCount} total={flow.length} pageSize={pageSize} onPageChange={setPage} />
      </Card>
    </Page>
  );
}