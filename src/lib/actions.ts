import { buildSession, homeFor } from "@/lib/auth";
import { getDemoSnapshot, updateDemo } from "@/lib/demo-store";
import { clampToDemoToday, getDemoToday, invoiceTotals, monthLongLabel, getDemoMonth } from "@/lib/finance";
import { initialsFrom, uid } from "@/lib/format";
import { ROLE_RANK, can } from "@/lib/permissions";
import { getSession, setSession } from "@/lib/session";
import { toastSuccess } from "@/lib/toast-store";
import type { Permission } from "@/types/demo";
import type { InvoiceLine } from "@/types/demo";

function session() {
  return getSession();
}

function allow(permission: Permission) {
  const current = session();
  if (!current) return null;
  if (!can(current.role, permission, getDemoSnapshot(), current.organizationId)) return null;
  return current;
}

function allowPlatform() {
  const current = session();
  if (!current || current.role !== "Super Admin") return null;
  return current;
}

function audit(
  draft: { auditLogs: { id: string; scope: "organization" | "platform"; organizationId: string; actor: string; action: string; detail: string; createdAt: string }[] },
  entry: { scope: "organization" | "platform"; organizationId: string; actor: string; action: string; detail: string },
) {
  draft.auditLogs.unshift({
    ...entry,
    id: uid("aud"),
    createdAt: new Date().toISOString(),
  });
  if (typeof window !== "undefined") {
    queueMicrotask(() => {
      toastSuccess(entry.action, entry.detail);
    });
  }
}

export function switchWorkspace(organizationId: string) {
  const current = session();
  if (!current) return null;
  const state = getDemoSnapshot();
  const membership = state.memberships.find(
    (item) => item.userId === current.id && item.organizationId === organizationId,
  );
  const user = state.users.find((item) => item.id === current.id);
  const org = state.organizations.find((item) => item.id === organizationId);
  if (!membership || !user || org?.status === "suspended") return null;
  const next = buildSession(user, state, organizationId);
  setSession(next);
  toastSuccess("Workspace switched", org?.name ?? "Your active company was updated.");
  return homeFor(next.role);
}

export function categorizeTransaction(id: string, category: string) {
  const current = allow("finance.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.transactions.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row) return;
    row.category = category;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Category updated",
      detail: `${row.description} marked as ${category}.`,
    });
  });
}

export function saveAccount(input: {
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
}) {
  const current = allow("finance.write");
  if (!current || !input.name.trim() || !input.institution.trim()) return null;
  let savedId = input.id ?? "";
  updateDemo((draft) => {
    const name = input.name.trim();
    const institution = input.institution.trim();
    const mask = input.mask.trim() || "0000";
    const kind = input.kind.trim() || "operating";
    const ifsc = (input.ifsc ?? "").trim();
    const currency = ((input.currency ?? "INR").trim() || "INR").toUpperCase();
    const country = (input.country ?? (currency === "INR" ? "IN" : "")).trim().toUpperCase();
    const swift = (input.swift ?? "").trim().toUpperCase();
    if (input.id) {
      const row = draft.accounts.find((item) => item.id === input.id && item.organizationId === current.organizationId);
      if (!row || row.status === "archived") return;
      row.name = name;
      row.institution = institution;
      row.mask = mask;
      row.kind = kind;
      row.ifsc = ifsc;
      row.currency = currency;
      row.country = country;
      row.swift = swift;
      savedId = row.id;
      audit(draft, {
        scope: "organization",
        organizationId: current.organizationId,
        actor: current.name,
        action: "Account updated",
        detail: `${name} · ${currency}`,
      });
      return;
    }
    savedId = uid("acc");
    draft.accounts.unshift({
      id: savedId,
      organizationId: current.organizationId,
      name,
      institution,
      mask,
      kind,
      balance: Math.max(0, input.balance),
      ifsc,
      currency,
      country,
      swift,
      status: "active",
      lastSyncedAt: new Date().toISOString(),
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Account added",
      detail: `${name} · ${currency}`,
    });
  });
  return savedId || null;
}

export function archiveAccount(id: string) {
  const current = allow("finance.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.accounts.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row) return;
    row.status = "archived";
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Account archived",
      detail: row.name,
    });
  });
}

export function syncAccount(id: string): number {
  const current = allow("finance.write");
  if (!current) return 0;
  let delta = 0;
  updateDemo((draft) => {
    const row = draft.accounts.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status === "archived") return;
    const roll = Math.random();
    if (roll < 0.4) {
      delta = Math.round((150 + Math.random() * 3850) / 50) * 50;
      row.balance = Math.max(0, row.balance + delta);
    } else if (roll < 0.7 && row.balance > 0) {
      const raw = Math.round((100 + Math.random() * 2400) / 50) * 50;
      delta = -Math.min(row.balance, raw);
      row.balance = Math.max(0, row.balance + delta);
    }
    row.lastSyncedAt = new Date().toISOString();
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Account synced",
      detail: `${row.name} · simulated bank feed${delta !== 0 ? ` (${delta > 0 ? "+" : ""}${delta})` : ""}`,
    });
  });
  return delta;
}

export function saveTransaction(input: {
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
}) {
  const current = allow("finance.write");
  if (!current || !input.accountId || !input.description.trim() || input.amount <= 0 || !input.date) return null;
  const date = clampToDemoToday(input.date);
  let savedId = input.id ?? "";
  updateDemo((draft) => {
    const account = draft.accounts.find(
      (item) => item.id === input.accountId && item.organizationId === current.organizationId && item.status !== "archived",
    );
    if (!account) return;
    const description = input.description.trim();
    const category = input.category.trim() || "General";
    const counterparty = input.counterparty.trim() || "—";
    const reference = (input.reference ?? "").trim();
    const notes = (input.notes ?? "").trim();
    if (input.id) {
      const row = draft.transactions.find((item) => item.id === input.id && item.organizationId === current.organizationId);
      if (!row || row.status === "archived") return;
      const signedOld = row.type === "income" ? row.amount : row.type === "expense" ? -row.amount : 0;
      const signedNew = input.type === "income" ? input.amount : input.type === "expense" ? -input.amount : 0;
      if (row.accountId === account.id) account.balance += signedNew - signedOld;
      else {
        const previous = draft.accounts.find((item) => item.id === row.accountId);
        if (previous) previous.balance -= signedOld;
        account.balance += signedNew;
      }
      row.accountId = account.id;
      row.date = date;
      row.description = description;
      row.type = input.type;
      row.amount = input.amount;
      row.category = category;
      row.counterparty = counterparty;
      row.reference = reference;
      row.notes = notes;
      savedId = row.id;
      audit(draft, {
        scope: "organization",
        organizationId: current.organizationId,
        actor: current.name,
        action: "Transaction updated",
        detail: description,
      });
      return;
    }
    savedId = uid("tx");
    const signed = input.type === "income" ? input.amount : input.type === "expense" ? -input.amount : 0;
    account.balance += signed;
    draft.transactions.unshift({
      id: savedId,
      organizationId: current.organizationId,
      accountId: account.id,
      date,
      description,
      type: input.type,
      amount: input.amount,
      category,
      counterparty,
      reference,
      notes,
      status: "posted",
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Transaction created",
      detail: description,
    });
  });
  return savedId || null;
}

export function archiveTransaction(id: string) {
  const current = allow("finance.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.transactions.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status === "archived") return;
    const account = draft.accounts.find((item) => item.id === row.accountId);
    if (account) {
      const signed = row.type === "income" ? row.amount : row.type === "expense" ? -row.amount : 0;
      account.balance -= signed;
    }
    row.status = "archived";
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Transaction archived",
      detail: row.description,
    });
  });
}

export function saveExpense(input: {
  id?: string;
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
}) {
  const current = allow("finance.write");
  if (!current || !input.merchant.trim() || input.amount <= 0 || !input.date) return null;
  const date = clampToDemoToday(input.date);
  let savedId = input.id ?? "";
  updateDemo((draft) => {
    const merchant = input.merchant.trim();
    const category = input.category.trim() || "Operations";
    const note = input.note.trim();
    const receiptName = (input.receiptName ?? "").trim() || "receipt.pdf";
    const paymentMethod = input.paymentMethod ?? "reimburse";
    const reference = (input.reference ?? "").trim() || undefined;
    const validAccount = input.accountId
      ? draft.accounts.find(
          (a) => a.id === input.accountId && a.organizationId === current.organizationId && a.status !== "archived",
        )
      : undefined;
    const accountId =
      paymentMethod === "reimburse"
        ? undefined
        : validAccount?.id ??
          (paymentMethod === "cash"
            ? draft.accounts.find(
                (a) => a.organizationId === current.organizationId && a.kind === "cash" && a.status !== "archived",
              )?.id
            : undefined);

    if (input.id) {
      const row = draft.expenses.find((item) => item.id === input.id && item.organizationId === current.organizationId);
      if (!row || row.archived || row.status !== "pending") return;
      row.merchant = merchant;
      row.category = category;
      row.amount = input.amount;
      row.date = date;
      row.note = note;
      row.receiptName = receiptName;
      if (input.receiptDataUrl !== undefined) row.receiptDataUrl = input.receiptDataUrl;
      if (input.receiptMime !== undefined) row.receiptMime = input.receiptMime;
      row.paymentMethod = paymentMethod;
      row.accountId = accountId;
      row.reference = reference;
      savedId = row.id;
      audit(draft, {
        scope: "organization",
        organizationId: current.organizationId,
        actor: current.name,
        action: "Expense updated",
        detail: merchant,
      });
      return;
    }
    savedId = uid("exp");
    draft.expenses.unshift({
      id: savedId,
      organizationId: current.organizationId,
      submittedBy: current.name,
      merchant,
      category,
      amount: input.amount,
      date,
      status: "pending",
      note,
      receiptName,
      receiptDataUrl: input.receiptDataUrl,
      receiptMime: input.receiptMime,
      paymentMethod,
      accountId,
      reference,
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Expense submitted",
      detail: merchant,
    });
  });
  return savedId || null;
}

export function archiveExpense(id: string) {
  const current = allow("finance.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.expenses.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row) return;
    row.archived = true;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Expense archived",
      detail: row.merchant,
    });
  });
}

export function setExpenseStatus(
  id: string,
  status: "approved" | "rejected",
  options?: { accountId?: string; transactionId?: string },
) {
  const current = allow("expense.approve");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.expenses.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status !== "pending" || row.archived) return;
    row.status = status;

    if (status === "approved") {
      // Path B: link to an existing unlinked bank/cash debit (no double deduction)
      const matchedTx = options?.transactionId
        ? draft.transactions.find(
            (tx) =>
              tx.id === options.transactionId &&
              tx.organizationId === current.organizationId &&
              tx.status !== "archived" &&
              tx.type === "expense" &&
              !tx.sourceId,
          )
        : undefined;

      if (matchedTx) {
        matchedTx.sourceType = "expense";
        matchedTx.sourceId = row.id;
        row.transactionId = matchedTx.id;
        row.accountId = matchedTx.accountId;
      } else if (!row.transactionId) {
        // Path A: auto-post a ledger transaction against the chosen Bank or Cash account
        const orgAccounts = draft.accounts.filter(
          (a) => a.organizationId === current.organizationId && a.status !== "archived",
        );
        const preferredId = options?.accountId || row.accountId;
        const account =
          (preferredId ? orgAccounts.find((a) => a.id === preferredId) : undefined) ??
          (row.paymentMethod === "cash" ? orgAccounts.find((a) => a.kind === "cash") : undefined) ??
          orgAccounts.find((a) => a.kind === "operating") ??
          orgAccounts[0];

        if (account) {
          const txId = uid("tx");
          account.balance -= row.amount;
          draft.transactions.unshift({
            id: txId,
            organizationId: current.organizationId,
            accountId: account.id,
            date: row.date,
            description: `Expense · ${row.merchant}`,
            type: "expense",
            amount: row.amount,
            category: row.category,
            counterparty: row.merchant,
            reference: row.reference,
            notes: row.note || `Approved expense by ${row.submittedBy}`,
            status: "posted",
            sourceType: "expense",
            sourceId: row.id,
          });
          row.accountId = account.id;
          row.transactionId = txId;
        }
      }
    }

    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: status === "approved" ? "Expense approved" : "Expense rejected",
      detail: `${row.merchant} · ${row.amount}`,
    });
  });
}

export function linkExpenseToTransaction(expenseId: string, transactionId: string) {
  const current = allow("finance.write");
  if (!current) return false;
  let linked = false;
  updateDemo((draft) => {
    const expense = draft.expenses.find(
      (e) => e.id === expenseId && e.organizationId === current.organizationId && !e.archived,
    );
    const tx = draft.transactions.find(
      (t) =>
        t.id === transactionId &&
        t.organizationId === current.organizationId &&
        t.status !== "archived" &&
        t.type === "expense" &&
        !t.sourceId,
    );
    if (!expense || !tx || expense.transactionId) return;
    tx.sourceType = "expense";
    tx.sourceId = expense.id;
    expense.transactionId = tx.id;
    expense.accountId = tx.accountId;
    linked = true;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Linked expense to transaction",
      detail: `${expense.merchant} ↔ ${tx.description}`,
    });
  });
  return linked;
}

export function unlinkTransaction(transactionId: string) {
  const current = allow("finance.write");
  if (!current) return;
  updateDemo((draft) => {
    const tx = draft.transactions.find(
      (t) => t.id === transactionId && t.organizationId === current.organizationId,
    );
    if (!tx || !tx.sourceId) return;
    if (tx.sourceType === "expense") {
      const exp = draft.expenses.find((e) => e.id === tx.sourceId);
      if (exp && exp.transactionId === tx.id) exp.transactionId = undefined;
    } else if (tx.sourceType === "payment") {
      const pay = draft.payments.find((p) => p.id === tx.sourceId);
      if (pay && pay.transactionId === tx.id) pay.transactionId = undefined;
    }
    tx.sourceType = undefined;
    tx.sourceId = undefined;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Unlinked transaction",
      detail: tx.description,
    });
  });
}

export function saveBudget(input: { id?: string; name: string; category: string; limit: number }) {
  const current = allow("finance.write");
  if (!current || !input.name.trim() || input.limit <= 0) return null;
  let savedId = input.id ?? "";
  updateDemo((draft) => {
    const name = input.name.trim();
    const category = input.category.trim() || "Operations";
    if (input.id) {
      const row = draft.budgets.find((item) => item.id === input.id && item.organizationId === current.organizationId);
      if (!row || row.status === "archived") return;
      row.name = name;
      row.category = category;
      row.limit = input.limit;
      savedId = row.id;
      audit(draft, {
        scope: "organization",
        organizationId: current.organizationId,
        actor: current.name,
        action: "Budget updated",
        detail: name,
      });
      return;
    }
    savedId = uid("bud");
    draft.budgets.push({
      id: savedId,
      organizationId: current.organizationId,
      name,
      category,
      limit: input.limit,
      period: monthLongLabel(getDemoMonth()),
      status: "active",
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Budget created",
      detail: name,
    });
  });
  return savedId || null;
}

/** @deprecated Prefer saveBudget — kept for older call sites. */
export function addBudget(input: { name: string; category: string; limit: number }) {
  return saveBudget(input);
}

export function archiveBudget(id: string) {
  const current = allow("finance.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.budgets.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row) return;
    row.status = "archived";
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Budget archived",
      detail: row.name,
    });
  });
}

export function saveClient(input: {
  id?: string;
  name: string;
  email: string;
  city: string;
  phone: string;
  gstin?: string;
  address?: string;
  paymentTerms?: string;
}) {
  const current = allow("billing.write");
  if (!current || !input.name.trim()) return null;
  let savedId = input.id ?? "";
  updateDemo((draft) => {
    const name = input.name.trim();
    const email = input.email.trim();
    const phone = input.phone.trim();
    const city = input.city.trim();
    const gstin = (input.gstin ?? "").trim();
    const address = (input.address ?? "").trim();
    const paymentTerms = (input.paymentTerms ?? "").trim() || "Net 15";
    if (input.id) {
      const row = draft.clients.find((item) => item.id === input.id && item.organizationId === current.organizationId);
      if (!row || row.status === "archived") return;
      row.name = name;
      row.email = email;
      row.phone = phone;
      row.city = city;
      row.gstin = gstin;
      row.address = address;
      row.paymentTerms = paymentTerms;
      savedId = row.id;
      audit(draft, {
        scope: "organization",
        organizationId: current.organizationId,
        actor: current.name,
        action: "Client updated",
        detail: name,
      });
      return;
    }
    savedId = uid("cl");
    draft.clients.unshift({
      id: savedId,
      organizationId: current.organizationId,
      name,
      email,
      phone,
      city,
      gstin,
      address,
      paymentTerms,
      status: "active",
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Client added",
      detail: name,
    });
  });
  return savedId || null;
}

export function archiveClient(id: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.clients.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row) return;
    row.status = "archived";
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Client archived",
      detail: row.name,
    });
  });
}

/** @deprecated Prefer saveClient — kept for older call sites. */
export function addClient(input: { name: string; email: string; city: string; phone: string; gstin?: string }) {
  return saveClient(input);
}

export function saveInvoice(input: {
  id?: string;
  clientId: string;
  dueDate: string;
  notes: string;
  lines: InvoiceLine[];
  send?: boolean;
  taxRate?: number;
  discount?: number;
  poNumber?: string;
}) {
  const current = allow("billing.write");
  if (!current) return null;
  const lines = input.lines.filter((line) => line.description.trim() && line.quantity > 0 && line.rate > 0);
  if (!input.clientId || !input.dueDate || !lines.length) return null;
  const dueDate = clampToDemoToday(input.dueDate);
  const taxRate = input.taxRate != null && input.taxRate >= 0 ? (input.taxRate > 1 ? input.taxRate / 100 : input.taxRate) : 0.18;
  const discount = Math.max(0, input.discount ?? 0);
  const poNumber = (input.poNumber ?? "").trim();
  let savedId = input.id ?? "";
  updateDemo((draft) => {
    if (input.id) {
      const row = draft.invoices.find((item) => item.id === input.id && item.organizationId === current.organizationId);
      if (!row || row.status !== "draft") return;
      row.clientId = input.clientId;
      row.dueDate = dueDate;
      row.notes = input.notes;
      row.lines = lines;
      row.taxRate = taxRate;
      row.discount = discount;
      row.poNumber = poNumber;
      if (input.send) row.status = "sent";
      savedId = row.id;
    } else {
      const numbers = draft.invoices
        .map((item) => Number(item.number.replace(/\D/g, "")))
        .filter((value) => !Number.isNaN(value));
      const nextNumber = Math.max(1000, ...numbers) + 1;
      savedId = uid("inv");
      draft.invoices.unshift({
        id: savedId,
        organizationId: current.organizationId,
        clientId: input.clientId,
        number: `INV-${nextNumber}`,
        status: input.send ? "sent" : "draft",
        issueDate: getDemoToday(),
        dueDate,
        taxRate,
        amountPaid: 0,
        notes: input.notes,
        remindersSent: 0,
        lines,
        discount,
        poNumber,
      });
    }
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: input.send ? "Invoice sent" : "Invoice saved",
      detail: savedId,
    });
  });
  return savedId;
}

export function voidInvoice(id: string, reason = "") {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.invoices.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status === "paid" || row.status === "void") return;
    row.status = "void";
    row.voidReason = reason.trim() || "Voided by finance";
    draft.paymentLinks.forEach((link) => {
      if (link.invoiceId === row.id && (link.status === "active" || link.status === "open")) link.status = "revoked";
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Invoice voided",
      detail: `${row.number} · ${row.voidReason}`,
    });
  });
}

export function markInvoiceSent(id: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.invoices.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status !== "draft") return;
    row.status = "sent";
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Invoice sent",
      detail: row.number,
    });
  });
}

export function recordPartialPayment(invoiceId: string, amount: number, method = "UPI", accountId?: string) {
  const current = allow("billing.write");
  const sessionUser = getSession();
  // Public pay links have no session; logged-in users need billing.write.
  if (sessionUser && !current) return;
  updateDemo((draft) => {
    const invoice = draft.invoices.find((item) => item.id === invoiceId);
    if (!invoice || invoice.status === "paid" || invoice.status === "draft" || invoice.status === "void") return;
    const balance = invoiceTotals(invoice).balance;
    const pay = Math.min(Math.max(0, amount), balance);
    if (pay <= 0) return;
    invoice.amountPaid += pay;
    const remaining = invoiceTotals(invoice).balance;
    invoice.status = remaining <= 0 ? "paid" : "partial";
    const orgAccounts = draft.accounts.filter(
      (item) => item.organizationId === invoice.organizationId && item.status !== "archived",
    );
    const account =
      (accountId ? orgAccounts.find((item) => item.id === accountId) : undefined) ??
      (method.toLowerCase() === "cash" ? orgAccounts.find((item) => item.kind === "cash") : undefined) ??
      orgAccounts.find((item) => item.kind === "collections") ??
      orgAccounts.find((item) => item.kind === "operating") ??
      orgAccounts[0];
    const payId = uid("pay");
    const txId = account ? uid("tx") : undefined;
    draft.payments.unshift({
      id: payId,
      organizationId: invoice.organizationId,
      invoiceId: invoice.id,
      amount: pay,
      date: getDemoToday(),
      method,
      status: "received",
      accountId: account?.id,
      transactionId: txId,
    });
    if (account && txId) {
      account.balance += pay;
      draft.transactions.unshift({
        id: txId,
        organizationId: invoice.organizationId,
        accountId: account.id,
        date: getDemoToday(),
        description: `${invoice.number} payment`,
        type: "income",
        amount: pay,
        category: "Revenue",
        counterparty: "Client payment",
        status: "posted",
        sourceType: "payment",
        sourceId: payId,
      });
    }
    if (remaining <= 0) {
      draft.paymentLinks.forEach((link) => {
        if (link.invoiceId === invoice.id) link.status = "paid";
      });
    }
    const recipients = draft.memberships.filter(
      (item) =>
        item.organizationId === invoice.organizationId &&
        ["Owner", "Admin", "Finance Manager", "Accountant"].includes(item.role),
    );
    recipients.forEach((member) => {
      draft.notifications.unshift({
        id: uid("ntf"),
        userId: member.userId,
        organizationId: invoice.organizationId,
        title: "Payment received",
        body: `${invoice.number} · ${method} · ${pay}`,
        tone: "info",
        read: false,
        href: `/app/invoices/${invoice.id}`,
        createdAt: new Date().toISOString(),
      });
    });
    audit(draft, {
      scope: "organization",
      organizationId: invoice.organizationId,
      actor: current?.name ?? "Public pay page",
      action: "Payment recorded",
      detail: `${invoice.number} · ${pay}`,
    });
  });
}

export function recordPayment(invoiceId: string, method = "UPI", accountId?: string) {
  const state = getDemoSnapshot();
  const invoice = state.invoices.find((item) => item.id === invoiceId);
  if (!invoice) return;
  const amount = invoiceTotals(invoice).balance;
  recordPartialPayment(invoiceId, amount, method, accountId);
}

export function createPaymentLink(invoiceId: string) {
  const current = allow("billing.write");
  if (!current) return null;
  let code = "";
  updateDemo((draft) => {
    const invoice = draft.invoices.find((item) => item.id === invoiceId && item.organizationId === current.organizationId);
    if (!invoice) return;
    const existing = draft.paymentLinks.find((link) => link.invoiceId === invoice.id && link.status !== "paid");
    if (existing) {
      code = existing.code;
      return;
    }
    code = uid("pay").slice(-6);
    draft.paymentLinks.unshift({
      id: uid("pl"),
      organizationId: current.organizationId,
      invoiceId: invoice.id,
      code,
      status: "active",
      createdAt: getDemoToday(),
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Payment link created",
      detail: `${invoice.number} · ${code}`,
    });
  });
  return code;
}

export function sendReminder(invoiceId: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const invoice = draft.invoices.find((item) => item.id === invoiceId && item.organizationId === current.organizationId);
    if (!invoice || invoice.status === "paid" || invoice.status === "draft") return;
    invoice.remindersSent += 1;
    draft.notifications.unshift({
      id: uid("nt"),
      userId: current.id,
      organizationId: current.organizationId,
      title: `Reminder queued for ${invoice.number}`,
      body: "Email queued via provider API (simulated). Delivery will use your connected mail service in production.",
      tone: "info",
      read: false,
      href: `/app/invoices/${invoice.id}`,
      createdAt: new Date().toISOString(),
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Reminder sent",
      detail: invoice.number,
    });
  });
}

export function revokePaymentLink(id: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.paymentLinks.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status === "paid") return;
    row.status = "revoked";
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Payment link revoked",
      detail: row.code,
    });
  });
}

export function toggleRecurring(id: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.recurring.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status === "archived") return;
    row.active = !row.active;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: row.active ? "Recurring resumed" : "Recurring paused",
      detail: row.name,
    });
  });
}

export function saveRecurring(input: {
  id?: string;
  clientId: string;
  name: string;
  amount: number;
  interval: string;
  nextDate: string;
}) {
  const current = allow("billing.write");
  if (!current || !input.clientId || !input.name.trim() || input.amount <= 0 || !input.nextDate) return null;
  const nextDate = clampToDemoToday(input.nextDate);
  let savedId = input.id ?? "";
  updateDemo((draft) => {
    const name = input.name.trim();
    if (input.id) {
      const row = draft.recurring.find((item) => item.id === input.id && item.organizationId === current.organizationId);
      if (!row || row.status === "archived") return;
      row.clientId = input.clientId;
      row.name = name;
      row.amount = input.amount;
      row.interval = input.interval || "monthly";
      row.nextDate = nextDate;
      savedId = row.id;
    } else {
      savedId = uid("rec");
      draft.recurring.unshift({
        id: savedId,
        organizationId: current.organizationId,
        clientId: input.clientId,
        name,
        amount: input.amount,
        interval: input.interval || "monthly",
        nextDate,
        active: true,
        status: "active",
      });
    }
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: input.id ? "Recurring updated" : "Recurring created",
      detail: name,
    });
  });
  return savedId || null;
}

export function archiveRecurring(id: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.recurring.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row) return;
    row.status = "archived";
    row.active = false;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Recurring archived",
      detail: row.name,
    });
  });
}

export function toggleAutomation(id: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.automationRules.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status === "archived") return;
    row.enabled = !row.enabled;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: row.enabled ? "Automation enabled" : "Automation disabled",
      detail: row.name,
    });
  });
}

export function saveAutomationRule(input: {
  id?: string;
  name: string;
  timing: string;
  templateId: string;
}) {
  const current = allow("billing.write");
  if (!current || !input.name.trim() || !input.templateId) return null;
  let savedId = input.id ?? "";
  updateDemo((draft) => {
    const name = input.name.trim();
    const timing = input.timing.trim() || "3 days overdue";
    if (input.id) {
      const row = draft.automationRules.find((item) => item.id === input.id && item.organizationId === current.organizationId);
      if (!row || row.status === "archived") return;
      row.name = name;
      row.timing = timing;
      row.templateId = input.templateId;
      savedId = row.id;
    } else {
      savedId = uid("auto");
      draft.automationRules.unshift({
        id: savedId,
        organizationId: current.organizationId,
        name,
        timing,
        enabled: true,
        templateId: input.templateId,
        status: "active",
      });
    }
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: input.id ? "Automation updated" : "Automation created",
      detail: name,
    });
  });
  return savedId || null;
}

export function archiveAutomationRule(id: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.automationRules.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row) return;
    row.status = "archived";
    row.enabled = false;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Automation archived",
      detail: row.name,
    });
  });
}

export function updateMemberRole(userId: string, role: string) {
  const current = allow("team");
  if (!current || !role || role === "Owner" || role === "Super Admin" || userId === current.id) return;
  updateDemo((draft) => {
    const actorMembership = draft.memberships.find(
      (item) => item.userId === current.id && item.organizationId === current.organizationId,
    );
    const membership = draft.memberships.find(
      (item) => item.userId === userId && item.organizationId === current.organizationId,
    );
    if (!membership || membership.role === "Owner" || !actorMembership) return;
    const actorRank = ROLE_RANK[actorMembership.role] ?? 0;
    const targetRank = ROLE_RANK[membership.role] ?? 0;
    const nextRank = ROLE_RANK[role] ?? 0;
    if (current.role !== "Owner" && (targetRank >= actorRank || nextRank >= actorRank)) return;
    membership.role = role;
    const user = draft.users.find((item) => item.id === userId);
    if (user && user.organizationId === current.organizationId) user.role = role;
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Member role updated",
      detail: `${user?.email ?? userId} → ${role}`,
    });
  });
}

export function removeMember(userId: string) {
  const current = allow("team");
  if (!current || userId === current.id) return;
  updateDemo((draft) => {
    const actorMembership = draft.memberships.find(
      (item) => item.userId === current.id && item.organizationId === current.organizationId,
    );
    const membership = draft.memberships.find(
      (item) => item.userId === userId && item.organizationId === current.organizationId,
    );
    if (!membership || membership.role === "Owner" || !actorMembership) return;
    const actorRank = ROLE_RANK[actorMembership.role] ?? 0;
    const targetRank = ROLE_RANK[membership.role] ?? 0;
    if (current.role !== "Owner" && targetRank >= actorRank) return;
    draft.memberships = draft.memberships.filter((item) => item.id !== membership.id);
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Member removed",
      detail: userId,
    });
  });
}

export function revokeInvite(id: string) {
  const current = allow("team");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.invites.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (!row || row.status !== "pending") return;
    row.status = "revoked";
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Invite revoked",
      detail: row.email,
    });
  });
}

export function updateTemplate(id: string, body: string) {
  const current = allow("billing.write");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.emailTemplates.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (row) row.body = body;
  });
}

export function dismissAnomaly(id: string) {
  const current = allow("ai");
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.anomalies.find((item) => item.id === id && item.organizationId === current.organizationId);
    if (row) row.status = "dismissed";
  });
}

export function addCopilotExchange(question: string, answer: string) {
  const current = allow("ai");
  if (!current) return;
  updateDemo((draft) => {
    const now = new Date().toISOString();
    draft.copilotMessages.push(
      {
        id: uid("msg"),
        organizationId: current.organizationId,
        userId: current.id,
        role: "user",
        text: question,
        createdAt: now,
      },
      {
        id: uid("msg"),
        organizationId: current.organizationId,
        userId: current.id,
        role: "assistant",
        text: answer,
        createdAt: now,
      },
    );
  });
}

/** Remove a copilot message. Deleting a user question also drops its paired assistant reply. */
export function deleteCopilotMessage(id: string) {
  const current = allow("ai");
  if (!current) return;
  updateDemo((draft) => {
    const index = draft.copilotMessages.findIndex(
      (message) =>
        message.id === id &&
        message.userId === current.id &&
        message.organizationId === current.organizationId,
    );
    if (index < 0) return;
    const message = draft.copilotMessages[index];
    const removeIds = new Set<string>([message.id]);
    if (message.role === "user") {
      const reply = draft.copilotMessages[index + 1];
      if (
        reply &&
        reply.role === "assistant" &&
        reply.userId === current.id &&
        reply.organizationId === current.organizationId
      ) {
        removeIds.add(reply.id);
      }
    }
    draft.copilotMessages = draft.copilotMessages.filter((item) => !removeIds.has(item.id));
  });
}

export function generateReport(type: string, prompt: string, rows: { label: string; amount: number }[], summary: string) {
  const current = allow("ai");
  if (!current) return null;
  const id = uid("rep");
  updateDemo((draft) => {
    draft.reports.unshift({
      id,
      organizationId: current.organizationId,
      name: `${type} · ${getDemoToday()}`,
      type,
      summary: prompt.trim() ? `${summary} Prompt: ${prompt.trim()}` : summary,
      createdAt: getDemoToday(),
      rows,
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Report generated",
      detail: type,
    });
  });
  return id;
}

export function markNotificationRead(id: string) {
  const current = session();
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.notifications.find((item) => item.id === id && item.userId === current.id);
    if (row) row.read = true;
  });
}

export function markAllNotificationsRead() {
  const current = session();
  if (!current) return;
  updateDemo((draft) => {
    draft.notifications.forEach((item) => {
      if (item.userId === current.id && item.organizationId === current.organizationId) item.read = true;
    });
  });
}

export function savePreferences(prefs: {
  emailInvoices: boolean;
  emailOverdue: boolean;
  emailDigest: boolean;
  productUpdates: boolean;
}) {
  const current = session();
  if (!current) return;
  updateDemo((draft) => {
    const row = draft.preferences.find((item) => item.userId === current.id);
    if (row) Object.assign(row, prefs);
    else draft.preferences.push({ userId: current.id, ...prefs });
  });
}

export function inviteMember(email: string, role: string) {
  const current = allow("team");
  if (!current || !email.trim()) return null;
  const code = `FP-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  updateDemo((draft) => {
    draft.invites.unshift({
      id: uid("invite"),
      organizationId: current.organizationId,
      email: email.trim().toLowerCase(),
      role,
      code,
      status: "pending",
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Invite created",
      detail: `${email.trim()} as ${role}`,
    });
  });
  return code;
}

export function acceptInvite(code: string, profile?: { name: string; password: string }) {
  const state = getDemoSnapshot();
  const invite = state.invites.find((item) => item.code.toLowerCase() === code.toLowerCase() && item.status === "pending");
  if (!invite) return "That invite is missing or already used.";
  const current = session();
  if (!current && profile) {
    if (profile.name.trim().length < 2 || profile.password.length < 8) return "Add a name and an 8 character password.";
    if (state.users.some((user) => user.email.toLowerCase() === invite.email)) {
      return "An account with the invite email already exists. Sign in, then open this link again.";
    }
  }
  if (!current && !profile) return "Sign in or create the invited account.";

  let nextUserId = current?.id ?? "";
  updateDemo((draft) => {
    const row = draft.invites.find((item) => item.id === invite.id);
    if (!row || row.status !== "pending") return;
    const org = draft.organizations.find((item) => item.id === row.organizationId);
    if (!current && profile) {
      nextUserId = uid("usr");
      draft.users.push({
        id: nextUserId,
        name: profile.name.trim(),
        email: row.email,
        password: profile.password,
        role: row.role,
        organizationId: row.organizationId,
        organizationName: org?.name ?? "Workspace",
        avatarInitials: initialsFrom(profile.name),
        title: row.role,
        emailVerified: true,
        twoFactorEnabled: false,
        needsOnboarding: false,
      });
    }
    const userId = current?.id ?? nextUserId;
    const exists = draft.memberships.some(
      (item) => item.userId === userId && item.organizationId === row.organizationId,
    );
    if (!exists) {
      draft.memberships.push({
        id: uid("mem"),
        userId,
        organizationId: row.organizationId,
        role: row.role,
      });
    }
    row.status = "accepted";
    audit(draft, {
      scope: "organization",
      organizationId: row.organizationId,
      actor: profile?.name ?? current?.name ?? "Invite",
      action: "Invite accepted",
      detail: row.email,
    });
  });

  const user = getDemoSnapshot().users.find((item) => item.id === (current?.id ?? nextUserId));
  if (user) setSession(buildSession(user, getDemoSnapshot(), invite.organizationId));
  return null;
}

export function setRoleGrant(role: string, permission: Permission, enabled: boolean) {
  const current = session();
  if (!current) return;
  if (role === "Owner" || role === current.role) return;
  updateDemo((draft) => {
    const existing = draft.roleGrants.find(
      (item) =>
        item.organizationId === current.organizationId &&
        item.role === role &&
        item.permission === permission,
    );
    if (existing) existing.enabled = enabled;
    else {
      draft.roleGrants.push({
        organizationId: current.organizationId,
        role,
        permission,
        enabled,
      });
    }
  });
  toastSuccess(enabled ? "Permission enabled" : "Permission disabled", `${role} · ${permission}`);
}

export function updateOrganization(patch: {
  name: string;
  legalName: string;
  industry: string;
  gstin: string;
  address: string;
  website: string;
}) {
  const current = allow("org");
  if (!current || !patch.name.trim()) return;
  updateDemo((draft) => {
    const org = draft.organizations.find((item) => item.id === current.organizationId);
    if (!org) return;
    org.name = patch.name.trim();
    org.legalName = patch.legalName.trim();
    org.industry = patch.industry.trim();
    org.gstin = patch.gstin.trim();
    org.address = patch.address.trim();
    org.website = patch.website.trim();
    org.logoInitials = initialsFrom(org.name);
    draft.users.forEach((user) => {
      if (user.organizationId === org.id) user.organizationName = org.name;
    });
  });
  const user = getDemoSnapshot().users.find((item) => item.id === current.id);
  if (user) setSession(buildSession(user, getDemoSnapshot(), current.organizationId));
}

export function completeOnboarding(companyName: string, industry: string) {
  const current = session();
  if (!current || !companyName.trim()) return;
  updateDemo((draft) => {
    const org = draft.organizations.find((item) => item.id === current.organizationId);
    const user = draft.users.find((item) => item.id === current.id);
    if (org) {
      org.name = companyName.trim();
      org.industry = industry.trim();
      org.logoInitials = initialsFrom(org.name);
      org.status = "trial";
    }
    if (user) {
      user.needsOnboarding = false;
      user.emailVerified = true;
      user.organizationName = companyName.trim();
    }
  });
  const user = getDemoSnapshot().users.find((item) => item.id === current.id);
  if (user) setSession(buildSession(user, getDemoSnapshot()));
}

export function updateProfile(patch: { name: string; title: string; phone: string }) {
  const current = session();
  if (!current || patch.name.trim().length < 2) return;
  updateDemo((draft) => {
    const user = draft.users.find((item) => item.id === current.id);
    if (!user) return;
    user.name = patch.name.trim();
    user.title = patch.title.trim();
    user.phone = patch.phone.trim();
    user.avatarInitials = initialsFrom(user.name);
  });
  const user = getDemoSnapshot().users.find((item) => item.id === current.id);
  if (user) setSession(buildSession(user, getDemoSnapshot(), current.organizationId));
}

export function changePassword(currentPassword: string, nextPassword: string) {
  const current = session();
  if (!current) return "Sign in again.";
  const user = getDemoSnapshot().users.find((item) => item.id === current.id);
  if (!user || user.password !== currentPassword) return "Current password is wrong.";
  if (nextPassword.length < 8 || !/[A-Z]/.test(nextPassword) || !/[0-9]/.test(nextPassword)) {
    return "Use at least 8 characters, with one uppercase letter and one number.";
  }
  updateDemo((draft) => {
    const row = draft.users.find((item) => item.id === current.id);
    if (row) row.password = nextPassword;
  });
  return null;
}

export function setTwoFactor(enabled: boolean) {
  const current = session();
  if (!current) return;
  updateDemo((draft) => {
    const user = draft.users.find((item) => item.id === current.id);
    if (user) user.twoFactorEnabled = enabled;
  });
  if (enabled) {
    toastSuccess("Two-factor enabled", "Sign-in will ask for a verification code.");
  } else {
    toastSuccess("Two-factor disabled", "You can sign in with your password only.");
  }
}

export function setPlan(planName: string) {
  const current = allow("subscription");
  if (!current) return;
  updateDemo((draft) => {
    const org = draft.organizations.find((item) => item.id === current.organizationId);
    const plan = draft.plans.find((item) => item.name === planName);
    if (!org || !plan) return;
    org.plan = plan.name;
    if (plan.price > 0) {
      draft.platformPayments.unshift({
        id: uid("pb"),
        organizationId: org.id,
        amount: plan.price,
        date: getDemoToday(),
        status: "paid",
        description: `${plan.name} plan · changed ${getDemoToday()}`,
      });
    }
    audit(draft, {
      scope: "organization",
      organizationId: org.id,
      actor: current.name,
      action: "Plan changed",
      detail: plan.name,
    });
  });
}

export function suspendOrganization(organizationId: string, suspend: boolean) {
  const current = allowPlatform();
  if (!current) return;
  updateDemo((draft) => {
    const org = draft.organizations.find((item) => item.id === organizationId);
    if (!org) return;
    org.status = suspend ? "suspended" : "active";
    audit(draft, {
      scope: "platform",
      organizationId: "platform",
      actor: current.name,
      action: suspend ? "Organization suspended" : "Organization restored",
      detail: org.name,
    });
  });
}

export function createTenant(input: { name: string; plan: string; ownerName: string; ownerEmail: string }) {
  const current = allowPlatform();
  if (!current || !input.name.trim() || !input.ownerEmail.trim()) return "Company name and owner email are required.";
  if (getDemoSnapshot().users.some((user) => user.email.toLowerCase() === input.ownerEmail.trim().toLowerCase())) {
    return "That owner email already has an account.";
  }
  const orgId = uid("org");
  const userId = uid("usr");
  updateDemo((draft) => {
    draft.organizations.unshift({
      id: orgId,
      name: input.name.trim(),
      legalName: input.name.trim(),
      industry: "",
      gstin: "",
      address: "",
      website: "",
      plan: input.plan,
      status: "active",
      color: "#123456",
      logoInitials: initialsFrom(input.name),
      createdAt: getDemoToday(),
    });
    draft.users.push({
      id: userId,
      name: input.ownerName.trim() || "Owner",
      email: input.ownerEmail.trim().toLowerCase(),
      password: "Cashmind@Demo1",
      role: "Owner",
      organizationId: orgId,
      organizationName: input.name.trim(),
      avatarInitials: initialsFrom(input.ownerName || input.name),
      emailVerified: true,
      twoFactorEnabled: false,
      needsOnboarding: false,
    });
    draft.memberships.push({ id: uid("mem"), userId, organizationId: orgId, role: "Owner" });
    audit(draft, {
      scope: "platform",
      organizationId: "platform",
      actor: current.name,
      action: "Organization created",
      detail: input.name.trim(),
    });
  });
  return null;
}

export function setTenantPlan(organizationId: string, planName: string) {
  const current = allowPlatform();
  if (!current) return;
  updateDemo((draft) => {
    const org = draft.organizations.find((item) => item.id === organizationId);
    if (!org) return;
    org.plan = planName;
    audit(draft, {
      scope: "platform",
      organizationId: "platform",
      actor: current.name,
      action: "Plan changed",
      detail: `${org.name} → ${planName}`,
    });
  });
}

export function createSupportTicket(input: {
  subject: string;
  priority: string;
  message: string;
}) {
  const current = allow("support");
  const subject = input.subject.trim();
  const message = input.message.trim();
  if (!current || !subject || !message) return null;
  const id = uid("tkt");
  const now = new Date().toISOString();
  updateDemo((draft) => {
    draft.tickets.unshift({
      id,
      organizationId: current.organizationId,
      subject,
      status: "open",
      priority: input.priority || "Medium",
      requester: current.name,
      createdAt: now,
      messages: [
        {
          id: uid("tm"),
          author: current.name,
          body: message,
          at: now,
          staff: false,
        },
      ],
    });
    audit(draft, {
      scope: "organization",
      organizationId: current.organizationId,
      actor: current.name,
      action: "Support ticket opened",
      detail: subject,
    });
  });
  return id;
}

export function replySupportTicket(id: string, body: string) {
  const current = allow("support");
  const trimmed = body.trim();
  if (!current || !trimmed) return;
  updateDemo((draft) => {
    const ticket = draft.tickets.find(
      (item) => item.id === id && item.organizationId === current.organizationId,
    );
    if (!ticket || ticket.status === "closed") return;
    ticket.status = "open";
    ticket.messages.push({
      id: uid("tm"),
      author: current.name,
      body: trimmed,
      at: new Date().toISOString(),
      staff: false,
    });
  });
}

export function replyTicket(id: string, body: string) {
  const current = allowPlatform();
  if (!current || !body.trim()) return;
  updateDemo((draft) => {
    const ticket = draft.tickets.find((item) => item.id === id);
    if (!ticket) return;
    ticket.status = "pending";
    ticket.messages.push({
      id: uid("tm"),
      author: current.name,
      body: body.trim(),
      at: new Date().toISOString(),
      staff: true,
    });
  });
}

export function closeTicket(id: string) {
  const current = allowPlatform();
  if (!current) return;
  updateDemo((draft) => {
    const ticket = draft.tickets.find((item) => item.id === id);
    if (ticket) ticket.status = "closed";
  });
}

export function publishAnnouncement(title: string, body: string, audience: string) {
  const current = allowPlatform();
  if (!current || !title.trim() || !body.trim()) return;
  updateDemo((draft) => {
    draft.announcements.unshift({
      id: uid("ann"),
      title: title.trim(),
      body: body.trim(),
      audience,
      createdAt: new Date().toISOString(),
    });
    const ownersAndAdminsOnly = audience === "Owners and admins";
    draft.users
      .filter((user) => {
        if (user.role === "Super Admin") return false;
        if (ownersAndAdminsOnly) return user.role === "Owner" || user.role === "Admin";
        return true;
      })
      .forEach((user) => {
        draft.notifications.unshift({
          id: uid("nt"),
          userId: user.id,
          organizationId: user.organizationId,
          title: title.trim(),
          body: body.trim(),
          tone: "info",
          read: false,
          href: "/app/announcements",
          createdAt: new Date().toISOString(),
        });
      });
    audit(draft, {
      scope: "platform",
      organizationId: "platform",
      actor: current.name,
      action: "Announcement sent",
      detail: title.trim(),
    });
  });
}

export function saveGlobalSettings(patch: {
  platformName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  allowSignups: boolean;
  defaultPlan: string;
}) {
  const current = allowPlatform();
  if (!current) return;
  updateDemo((draft) => {
    draft.globalSettings = { ...draft.globalSettings, ...patch };
  });
}
