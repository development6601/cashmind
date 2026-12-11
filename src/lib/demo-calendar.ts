import type { BankAccount, DemoState, Transaction } from "@/types/demo";

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Live demo "today" — follows the real calendar. */
export function getDemoToday(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Clamp a YYYY-MM-DD value so it never exceeds demo today. Empty → today. */
export function clampToDemoToday(value: string, now = new Date()): string {
  const today = getDemoToday(now);
  const trimmed = value.trim();
  if (!trimmed) return today;
  return trimmed > today ? today : trimmed;
}

/** Default for create forms: today. Edit forms: keep value unless it is in the future. */
export function initialFormDate(value?: string, now = new Date()): string {
  return clampToDemoToday(value ?? "", now);
}

export function getDemoMonth(now = new Date()): string {
  return getDemoToday(now).slice(0, 7);
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function getPriorMonth(now = new Date()): string {
  return shiftMonth(getDemoMonth(now), -1);
}

export function monthShortLabel(monthKey: string): string {
  const month = Number(monthKey.slice(5, 7));
  const year = monthKey.slice(0, 4);
  return `${MONTH_SHORT[month - 1]} ${year}`;
}

export function monthLongLabel(monthKey: string): string {
  const month = Number(monthKey.slice(5, 7));
  const year = monthKey.slice(0, 4);
  return `${MONTH_LONG[month - 1]} ${year}`;
}

export function recentMonthKeys(count = 3, now = new Date()): string[] {
  const current = getDemoMonth(now);
  return Array.from({ length: count }, (_, index) => shiftMonth(current, index - (count - 1)));
}

/** Inclusive trailing window ending at `endMonth` (oldest → newest). */
export function trailingMonthKeys(endMonth: string, count = 11): string[] {
  return Array.from({ length: count }, (_, index) => shiftMonth(endMonth, index - (count - 1)));
}

/** Month keys from `fromMonth` through `toMonth` inclusive (no future beyond toMonth). */
export function monthKeysBetween(fromMonth: string, toMonth: string): string[] {
  if (fromMonth > toMonth) return [];
  const keys: string[] = [];
  let cursor = fromMonth;
  while (cursor <= toMonth) {
    keys.push(cursor);
    cursor = shiftMonth(cursor, 1);
    if (keys.length > 120) break;
  }
  return keys;
}

/** All months of a calendar year, Jan → Dec (e.g. 2026-01 … 2026-12). */
export function yearMonthKeys(year?: number, now = new Date()): string[] {
  const target = year ?? now.getFullYear();
  return Array.from({ length: 12 }, (_, index) => `${target}-${pad(index + 1)}`);
}

/** Year-to-date months through the current calendar month. */
export function yearToDateMonthKeys(now = new Date()): string[] {
  const year = now.getFullYear();
  const through = now.getMonth() + 1;
  return Array.from({ length: through }, (_, index) => `${year}-${pad(index + 1)}`);
}

function hashSeed(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function makeRng(seed: number) {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function daysInMonth(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

function dayInMonth(monthKey: string, day: number) {
  return `${monthKey}-${pad(Math.min(Math.max(day, 1), daysInMonth(monthKey)))}`;
}

function pickAccount(accounts: BankAccount[], kind: string, fallbackIndex: number) {
  return accounts.find((account) => account.kind === kind) ?? accounts[fallbackIndex % accounts.length];
}

function buildMonthTransactions(orgId: string, accounts: BankAccount[], monthKey: string): Transaction[] {
  if (!accounts.length) return [];

  const rng = makeRng(hashSeed(`${orgId}:${monthKey}`));
  const monthName = MONTH_LONG[Number(monthKey.slice(5, 7)) - 1];
  const operating = pickAccount(accounts, "operating", 0);
  const collections = pickAccount(accounts, "collections", 0) ?? operating;
  const savings = pickAccount(accounts, "savings", 0);

  const incomeBase = 160000 + Math.round(rng() * 120000);
  const payroll = 520000 + Math.round(rng() * 140000);
  const rent = 24000 + Math.round(rng() * 70000);
  const software = 5000 + Math.round(rng() * 18000);
  const marketing = Math.round(rng() * 52000);
  const ops = 8000 + Math.round(rng() * 48000);
  const retainerB = 70000 + Math.round(rng() * 90000);
  const settlement = 18000 + Math.round(rng() * 40000);

  const rows: Transaction[] = [
    {
      id: `tx_auto_${orgId}_${monthKey}_in1`,
      organizationId: orgId,
      accountId: collections.id,
      date: dayInMonth(monthKey, 4 + Math.floor(rng() * 4)),
      description: `Client collections · ${monthName}`,
      type: "income",
      amount: incomeBase,
      category: "Revenue",
      counterparty: "Mixed clients",
    },
    {
      id: `tx_auto_${orgId}_${monthKey}_in2`,
      organizationId: orgId,
      accountId: collections.id,
      date: dayInMonth(monthKey, 12 + Math.floor(rng() * 6)),
      description: `Retainer batch · ${monthName}`,
      type: "income",
      amount: retainerB,
      category: "Revenue",
      counterparty: "Retainer clients",
    },
    {
      id: `tx_auto_${orgId}_${monthKey}_in3`,
      organizationId: orgId,
      accountId: operating.id,
      date: dayInMonth(monthKey, 18 + Math.floor(rng() * 6)),
      description: "UPI settlement batch",
      type: "income",
      amount: settlement,
      category: "Revenue",
      counterparty: "Razorpay",
    },
    {
      id: `tx_auto_${orgId}_${monthKey}_pay`,
      organizationId: orgId,
      accountId: operating.id,
      date: dayInMonth(monthKey, 1 + Math.floor(rng() * 2)),
      description: `${monthName} payroll`,
      type: "expense",
      amount: payroll,
      category: "Payroll",
      counterparty: "Payroll",
    },
    {
      id: `tx_auto_${orgId}_${monthKey}_rent`,
      organizationId: orgId,
      accountId: operating.id,
      date: dayInMonth(monthKey, 2),
      description: "Office rent",
      type: "expense",
      amount: rent,
      category: "Operations",
      counterparty: "Landlord",
    },
    {
      id: `tx_auto_${orgId}_${monthKey}_sw`,
      organizationId: orgId,
      accountId: operating.id,
      date: dayInMonth(monthKey, 8 + Math.floor(rng() * 5)),
      description: "Software & tools",
      type: "expense",
      amount: software,
      category: "Software",
      counterparty: "Vendors",
    },
  ];

  const marketingSpend = Math.max(8500, marketing);
  rows.push({
    id: `tx_auto_${orgId}_${monthKey}_mkt`,
    organizationId: orgId,
    accountId: operating.id,
    date: dayInMonth(monthKey, 10 + Math.floor(rng() * 8)),
    description: "Ads & growth",
    type: "expense",
    amount: marketingSpend,
    category: "Marketing",
    counterparty: "Meta",
  });

  const opsSpend = Math.max(12000, ops);
  rows.push({
    id: `tx_auto_${orgId}_${monthKey}_ops`,
    organizationId: orgId,
    accountId: operating.id,
    date: dayInMonth(monthKey, 14 + Math.floor(rng() * 8)),
    description: "Operations spend",
    type: "expense",
    amount: opsSpend,
    category: "Operations",
    counterparty: "Ops vendors",
  });

  rows.push({
    id: `tx_auto_${orgId}_${monthKey}_travel`,
    organizationId: orgId,
    accountId: operating.id,
    date: dayInMonth(monthKey, 16 + Math.floor(rng() * 6)),
    description: "Travel & field visits",
    type: "expense",
    amount: 6000 + Math.round(rng() * 22000),
    category: "Travel",
    counterparty: "Travel desk",
  });

  if (savings && rng() > 0.45) {
    rows.push({
      id: `tx_auto_${orgId}_${monthKey}_xfer`,
      organizationId: orgId,
      accountId: operating.id,
      date: dayInMonth(monthKey, 20 + Math.floor(rng() * 5)),
      description: "Transfer to savings",
      type: "transfer",
      amount: 40000 + Math.round(rng() * 80000),
      category: "Transfer",
      counterparty: savings.name,
    });
  }

  return rows;
}

/**
 * Ensures the full current calendar year (and a short recent window) have booked demo transactions.
 * Seed months stay as-is; missing months get deterministic dummy rows once.
 */
export function ensureRollingDemoMonths(state: DemoState, months = 3, now = new Date()): boolean {
  const keys = Array.from(new Set([...yearMonthKeys(now.getFullYear(), now), ...recentMonthKeys(months, now)]));
  let changed = false;

  for (const org of state.organizations) {
    const accounts = state.accounts.filter((account) => account.organizationId === org.id);
    if (!accounts.length) continue;

    for (const monthKey of keys) {
      const hasMonth = state.transactions.some(
        (transaction) =>
          transaction.organizationId === org.id &&
          transaction.date.startsWith(monthKey) &&
          transaction.type !== "transfer",
      );
      if (hasMonth) continue;

      state.transactions.push(...buildMonthTransactions(org.id, accounts, monthKey));
      changed = true;
    }
  }

  return changed;
}

const MONTH_NAME_TO_INDEX: Record<string, number> = Object.fromEntries(
  MONTH_LONG.map((name, index) => [name.toLowerCase(), index + 1]),
);

/** Resolve which YYYY-MM keys a budget period covers relative to "now". */
export function budgetPeriodMonths(period: string, now = new Date()): string[] {
  const trimmed = period.trim();
  const normalized = trimmed.toLowerCase();
  const current = getDemoMonth(now);

  const named = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (named) {
    const month = MONTH_NAME_TO_INDEX[named[1].toLowerCase()];
    if (month) return [`${named[2]}-${pad(month)}`];
  }

  if (normalized === "yearly" || normalized === "annual" || normalized.includes("year")) {
    return yearToDateMonthKeys(now);
  }

  if (normalized === "quarterly" || /^q[1-4]$/i.test(normalized) || normalized.includes("quarter")) {
    const monthIndex = now.getMonth(); // 0-11
    const quarterStart = Math.floor(monthIndex / 3) * 3;
    const year = now.getFullYear();
    return [0, 1, 2].map((offset) => `${year}-${pad(quarterStart + offset + 1)}`);
  }

  return [current];
}

/**
 * Upserts one daily "pulse" expense per budget so cards show live, day-changing spend
 * while still matching the transaction ledger.
 */
export function ensureDailyBudgetActivity(state: DemoState, now = new Date()): boolean {
  const today = getDemoToday(now);
  const monthKey = getDemoMonth(now);
  const day = Number(today.slice(8, 10));
  const days = daysInMonth(monthKey);
  let changed = false;

  for (const budget of state.budgets) {
    if (budget.status === "archived") continue;
    const accounts = state.accounts.filter((account) => account.organizationId === budget.organizationId);
    if (!accounts.length) continue;

    const operating = pickAccount(accounts, "operating", 0);
    const periodMonths = budgetPeriodMonths(budget.period, now);
    const periodProgress =
      periodMonths.length <= 1
        ? day / days
        : (Math.max(0, periodMonths.indexOf(monthKey)) + day / days) / Math.max(periodMonths.length, 1);

    const rng = makeRng(hashSeed(`${budget.id}:${today}`));
    const pace = 0.28 + rng() * 0.42;
    const target = Math.round(budget.limit * Math.min(0.92, Math.max(0.08, periodProgress * pace)));

    const id = `tx_budget_pulse_${budget.id}`;
    const otherSpent = state.transactions
      .filter(
        (transaction) =>
          transaction.id !== id &&
          transaction.organizationId === budget.organizationId &&
          transaction.type === "expense" &&
          transaction.category === budget.category &&
          periodMonths.some((month) => transaction.date.startsWith(month)),
      )
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    const amount = Math.max(0, target - otherSpent);
    const index = state.transactions.findIndex((transaction) => transaction.id === id);

    if (amount < 500) {
      if (index >= 0) {
        state.transactions.splice(index, 1);
        changed = true;
      }
      continue;
    }

    const next: Transaction = {
      id,
      organizationId: budget.organizationId,
      accountId: operating.id,
      date: today,
      description: `${budget.name} activity`,
      type: "expense",
      amount,
      category: budget.category,
      counterparty: "Workspace activity",
    };

    if (index >= 0) {
      const current = state.transactions[index];
      if (current.amount !== next.amount || current.date !== next.date || current.category !== next.category) {
        state.transactions[index] = next;
        changed = true;
      }
    } else {
      state.transactions.push(next);
      changed = true;
    }
  }

  return changed;
}

function shiftDays(now: Date, deltaDays: number): string {
  const shifted = new Date(now.getFullYear(), now.getMonth(), now.getDate() + deltaDays);
  return getDemoToday(shifted);
}

function upsertById<T extends { id: string }>(
  list: T[],
  record: T,
  isStale: (existing: T) => boolean,
  refreshDates: (existing: T) => void,
): boolean {
  const existing = list.find((item) => item.id === record.id);
  if (!existing) {
    list.unshift(record);
    return true;
  }
  if (isStale(existing)) {
    refreshDates(existing);
    return true;
  }
  return false;
}

/**
 * Ensures every dated GET page has realistic "today" and "yesterday" entries
 * so the workspace and platform views always look actively used on any date.
 */
export function ensureRecentDemoActivity(state: DemoState, now = new Date()): boolean {
  const today = getDemoToday(now);
  const yesterday = shiftDays(now, -1);
  const in14Days = shiftDays(now, 14);
  const todayIso = `${today}T09:30:00.000Z`;
  const yesterdayIso = `${yesterday}T15:15:00.000Z`;
  const syncIso = `${today}T08:45:00.000Z`;
  let changed = false;

  // 1. Bank accounts: keep lastSyncedAt fresh
  for (const account of state.accounts) {
    if (account.status === "archived") continue;
    if (!account.lastSyncedAt || account.lastSyncedAt.slice(0, 10) < today) {
      account.lastSyncedAt = syncIso;
      changed = true;
    }
  }

  for (const org of state.organizations) {
    const orgTag = org.id.replace(/[^a-z0-9]/gi, "").slice(-6) || "org";
    const orgClients = state.clients.filter((c) => c.organizationId === org.id && c.status !== "archived");
    const orgMembers = state.memberships.filter((m) => m.organizationId === org.id);
    const primaryUserId = orgMembers[0]?.userId ?? state.users[0]?.id ?? "usr_admin_001";

    // 1b. Ensure a "Cash in hand" (petty cash) account exists for every workspace
    const cashAccountId = `acc_live_${org.id}_cash`;
    let cashAccount = state.accounts.find(
      (a) => a.organizationId === org.id && a.kind === "cash" && a.status !== "archived",
    );
    if (!cashAccount) {
      cashAccount = {
        id: cashAccountId,
        organizationId: org.id,
        name: "Petty cash",
        institution: "Cash in hand",
        mask: "CASH",
        kind: "cash",
        balance: 42500,
        currency: "INR",
        country: "India",
        status: "active",
        lastSyncedAt: syncIso,
      };
      state.accounts.push(cashAccount);
      changed = true;
    }

    const orgAccounts = state.accounts.filter((a) => a.organizationId === org.id && a.status !== "archived");
    const operatingAccount =
      orgAccounts.find((a) => a.kind === "operating") ?? orgAccounts.find((a) => a.kind !== "cash") ?? cashAccount;
    const collectionsAccount = orgAccounts.find((a) => a.kind === "collections") ?? operatingAccount;

    // 2. Expenses (today + yesterday) & matching/linked ledger transactions
    const expTodayId = `exp_live_${org.id}_today`;
    const expYesterdayId = `exp_live_${org.id}_yesterday`;
    const txYesterdayExpId = `tx_live_${org.id}_exp_yesterday`;
    const txTodayMatchId = `tx_live_${org.id}_match_300`;

    // Unlinked bank debit of ₹300 today so Finance can test privacy-safe smart linking
    if (
      upsertById(
        state.transactions,
        {
          id: txTodayMatchId,
          organizationId: org.id,
          accountId: operatingAccount.id,
          date: today,
          description: "UPI debit · Data recharge",
          type: "expense",
          amount: 300,
          category: "Utilities",
          counterparty: "Jio Fiber",
          reference: "UTR30091",
          notes: "Auto-imported bank debit",
          status: "posted",
        },
        (tx) => tx.date !== today,
        (tx) => {
          tx.date = today;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.expenses,
        {
          id: expTodayId,
          organizationId: org.id,
          submittedBy: "Aanya Sharma",
          merchant: "Jio Fiber",
          category: "Utilities",
          amount: 300,
          date: today,
          status: "pending",
          note: "Monthly data recharge",
          receiptName: "receipt_today.pdf",
          paymentMethod: "bank",
          accountId: operatingAccount.id,
          reference: "UTR30091",
        },
        (e) => e.date !== today,
        (e) => {
          e.date = today;
        },
      )
    ) {
      changed = true;
    }

    // Yesterday's approved cash expense, already linked two-way to a Petty Cash transaction
    if (
      upsertById(
        state.transactions,
        {
          id: txYesterdayExpId,
          organizationId: org.id,
          accountId: cashAccount.id,
          date: yesterday,
          description: "Expense · Uber",
          type: "expense",
          amount: 920,
          category: "Travel",
          counterparty: "Uber",
          notes: "Client site visit (Cash)",
          status: "posted",
          sourceType: "expense",
          sourceId: expYesterdayId,
        },
        (tx) => tx.date !== yesterday,
        (tx) => {
          tx.date = yesterday;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.expenses,
        {
          id: expYesterdayId,
          organizationId: org.id,
          submittedBy: "Karthik Iyer",
          merchant: "Uber",
          category: "Travel",
          amount: 920,
          date: yesterday,
          status: "approved",
          note: "Client site visit",
          receiptName: "receipt_yesterday.pdf",
          paymentMethod: "cash",
          accountId: cashAccount.id,
          transactionId: txYesterdayExpId,
        },
        (e) => e.date !== yesterday || !e.transactionId,
        (e) => {
          e.date = yesterday;
          if (!e.paymentMethod) e.paymentMethod = "cash";
          if (!e.accountId) e.accountId = cashAccount.id;
          if (!e.transactionId) e.transactionId = txYesterdayExpId;
        },
      )
    ) {
      changed = true;
    }

    // 3. Invoices, Payments, Payment links (when org has clients)
    if (orgClients.length > 0) {
      const invTodayId = `inv_live_${org.id}_today`;
      const invYesterdayId = `inv_live_${org.id}_yesterday`;

      if (
        upsertById(
          state.invoices,
          {
            id: invTodayId,
            organizationId: org.id,
            clientId: orgClients[0].id,
            number: `INV-LIVE-${orgTag.toUpperCase()}-1`,
            status: "sent",
            issueDate: today,
            dueDate: in14Days,
            taxRate: 0.18,
            amountPaid: 0,
            notes: "Monthly retainer invoice",
            remindersSent: 0,
            lines: [{ description: "Monthly retainer", quantity: 1, rate: 18500 }],
          },
          (inv) => inv.issueDate !== today,
          (inv) => {
            inv.issueDate = today;
            inv.dueDate = in14Days;
          },
        )
      ) {
        changed = true;
      }

      if (
        upsertById(
          state.invoices,
          {
            id: invYesterdayId,
            organizationId: org.id,
            clientId: (orgClients[1] ?? orgClients[0]).id,
            number: `INV-LIVE-${orgTag.toUpperCase()}-2`,
            status: "partial",
            issueDate: yesterday,
            dueDate: in14Days,
            taxRate: 0.18,
            amountPaid: 8500,
            notes: "Implementation milestone",
            remindersSent: 1,
            lines: [{ description: "Implementation support", quantity: 2, rate: 8500 }],
          },
          (inv) => inv.issueDate !== yesterday,
          (inv) => {
            inv.issueDate = yesterday;
            inv.dueDate = in14Days;
          },
        )
      ) {
        changed = true;
      }

      // 4. Payments (today + yesterday) + linked income transaction for today's received payment
      const payTodayId = `pay_live_${org.id}_today`;
      const txTodayPayId = `tx_live_${org.id}_pay_today`;

      if (
        upsertById(
          state.transactions,
          {
            id: txTodayPayId,
            organizationId: org.id,
            accountId: collectionsAccount.id,
            date: today,
            description: `INV-LIVE-${orgTag.toUpperCase()}-2 payment`,
            type: "income",
            amount: 8500,
            category: "Revenue",
            counterparty: "Client payment",
            reference: "UPI-8500-LIVE",
            status: "posted",
            sourceType: "payment",
            sourceId: payTodayId,
          },
          (tx) => tx.date !== today,
          (tx) => {
            tx.date = today;
          },
        )
      ) {
        changed = true;
      }

      if (
        upsertById(
          state.payments,
          {
            id: payTodayId,
            organizationId: org.id,
            invoiceId: invYesterdayId,
            amount: 8500,
            date: today,
            method: "UPI",
            status: "received",
            accountId: collectionsAccount.id,
            transactionId: txTodayPayId,
          },
          (p) => p.date !== today || !p.transactionId,
          (p) => {
            p.date = today;
            if (!p.accountId) p.accountId = collectionsAccount.id;
            if (!p.transactionId) p.transactionId = txTodayPayId;
          },
        )
      ) {
        changed = true;
      }

      if (
        upsertById(
          state.payments,
          {
            id: `pay_live_${org.id}_yesterday`,
            organizationId: org.id,
            invoiceId: invTodayId,
            amount: 6400,
            date: yesterday,
            method: "NEFT",
            status: "pending",
          },
          (p) => p.date !== yesterday,
          (p) => {
            p.date = yesterday;
          },
        )
      ) {
        changed = true;
      }

      // 5. Payment links (today + yesterday)
      if (
        upsertById(
          state.paymentLinks,
          {
            id: `plink_live_${org.id}_today`,
            organizationId: org.id,
            invoiceId: invTodayId,
            code: `pay-live-${orgTag}-1`,
            status: "active",
            createdAt: today,
          },
          (pl) => pl.createdAt !== today,
          (pl) => {
            pl.createdAt = today;
          },
        )
      ) {
        changed = true;
      }

      if (
        upsertById(
          state.paymentLinks,
          {
            id: `plink_live_${org.id}_yesterday`,
            organizationId: org.id,
            invoiceId: invYesterdayId,
            code: `pay-live-${orgTag}-2`,
            status: "paid",
            createdAt: yesterday,
          },
          (pl) => pl.createdAt !== yesterday,
          (pl) => {
            pl.createdAt = yesterday;
          },
        )
      ) {
        changed = true;
      }
    }

    // 6. Notifications (today + yesterday)
    if (
      upsertById(
        state.notifications,
        {
          id: `ntf_live_${org.id}_today`,
          userId: primaryUserId,
          organizationId: org.id,
          title: "Payment received today",
          body: "UPI settlement of ₹8,500 cleared into operating account.",
          tone: "info",
          read: false,
          href: "/app/payments",
          createdAt: todayIso,
        },
        (n) => !n.createdAt.startsWith(today),
        (n) => {
          n.createdAt = todayIso;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.notifications,
        {
          id: `ntf_live_${org.id}_yesterday`,
          userId: primaryUserId,
          organizationId: org.id,
          title: "Expense awaiting approval",
          body: "New team expense claim submitted for review.",
          tone: "warning",
          read: false,
          href: "/app/expenses",
          createdAt: yesterdayIso,
        },
        (n) => !n.createdAt.startsWith(yesterday),
        (n) => {
          n.createdAt = yesterdayIso;
        },
      )
    ) {
      changed = true;
    }

    // 7. Organization audit logs (today + yesterday)
    if (
      upsertById(
        state.auditLogs,
        {
          id: `aud_live_${org.id}_today`,
          scope: "organization",
          organizationId: org.id,
          actor: "Aanya Sharma",
          action: "created invoice",
          detail: "Issued fresh retainer invoice",
          createdAt: todayIso,
        },
        (a) => !a.createdAt.startsWith(today),
        (a) => {
          a.createdAt = todayIso;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.auditLogs,
        {
          id: `aud_live_${org.id}_yesterday`,
          scope: "organization",
          organizationId: org.id,
          actor: "Karthik Iyer",
          action: "approved expense",
          detail: "Approved travel reimbursement claim",
          createdAt: yesterdayIso,
        },
        (a) => !a.createdAt.startsWith(yesterday),
        (a) => {
          a.createdAt = yesterdayIso;
        },
      )
    ) {
      changed = true;
    }

    // 8. Anomalies (today + yesterday)
    if (
      upsertById(
        state.anomalies,
        {
          id: `an_live_${org.id}_today`,
          organizationId: org.id,
          title: "Unusual software spend spike",
          detail: "Software category spend is 18% above the 30-day average.",
          severity: "medium",
          status: "open",
          amount: 4800,
          detectedAt: today,
        },
        (a) => a.detectedAt !== today,
        (a) => {
          a.detectedAt = today;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.anomalies,
        {
          id: `an_live_${org.id}_yesterday`,
          organizationId: org.id,
          title: "Late client settlement",
          detail: "Expected retainer payment is 2 days behind usual cycle.",
          severity: "low",
          status: "watch",
          amount: 12500,
          detectedAt: yesterday,
        },
        (a) => a.detectedAt !== yesterday,
        (a) => {
          a.detectedAt = yesterday;
        },
      )
    ) {
      changed = true;
    }

    // 9. Reports (today + yesterday)
    if (
      upsertById(
        state.reports,
        {
          id: `rep_live_${org.id}_today`,
          organizationId: org.id,
          name: "Daily cash snapshot",
          type: "cash",
          summary: "Live cash position and recent inflows/outflows.",
          createdAt: today,
          rows: [
            { label: "Cash inflows", amount: 185000 },
            { label: "Operating outflows", amount: 94200 },
          ],
        },
        (r) => r.createdAt !== today,
        (r) => {
          r.createdAt = today;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.reports,
        {
          id: `rep_live_${org.id}_yesterday`,
          organizationId: org.id,
          name: "Expense summary",
          type: "expense",
          summary: "Recent team expenses grouped by category.",
          createdAt: yesterday,
          rows: [
            { label: "Software & SaaS", amount: 14500 },
            { label: "Travel & ops", amount: 9200 },
          ],
        },
        (r) => r.createdAt !== yesterday,
        (r) => {
          r.createdAt = yesterday;
        },
      )
    ) {
      changed = true;
    }
  }

  // Platform-level collections
  const firstOrg = state.organizations[0];
  const secondOrg = state.organizations[1] ?? firstOrg;

  if (firstOrg) {
    // 10. Platform audit logs (today + yesterday)
    if (
      upsertById(
        state.auditLogs,
        {
          id: "aud_live_platform_today",
          scope: "platform",
          organizationId: firstOrg.id,
          actor: "Meera Desai",
          action: "reviewed workspace",
          detail: "Completed daily platform health check",
          createdAt: todayIso,
        },
        (a) => !a.createdAt.startsWith(today),
        (a) => {
          a.createdAt = todayIso;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.auditLogs,
        {
          id: "aud_live_platform_yesterday",
          scope: "platform",
          organizationId: secondOrg.id,
          actor: "Meera Desai",
          action: "updated billing",
          detail: "Verified subscription renewal batch",
          createdAt: yesterdayIso,
        },
        (a) => !a.createdAt.startsWith(yesterday),
        (a) => {
          a.createdAt = yesterdayIso;
        },
      )
    ) {
      changed = true;
    }

    // 11. Support tickets (today + yesterday)
    if (
      upsertById(
        state.tickets,
        {
          id: "tkt_live_today",
          organizationId: firstOrg.id,
          subject: "Bank feed sync confirmation",
          status: "open",
          priority: "medium",
          requester: "Aanya Sharma",
          createdAt: todayIso,
          messages: [
            {
              id: "tm_live_today_1",
              author: "Aanya Sharma",
              body: "Checking that today's bank sync completed cleanly.",
              at: todayIso,
              staff: false,
            },
          ],
        },
        (t) => !t.createdAt.startsWith(today),
        (t) => {
          t.createdAt = todayIso;
          if (t.messages[0]) t.messages[0].at = todayIso;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.tickets,
        {
          id: "tkt_live_yesterday",
          organizationId: secondOrg.id,
          subject: "Invoice PDF branding question",
          status: "pending",
          priority: "low",
          requester: "Rahul Mehta",
          createdAt: yesterdayIso,
          messages: [
            {
              id: "tm_live_prev_1",
              author: "Rahul Mehta",
              body: "Can we include our GSTIN in the invoice footer?",
              at: yesterdayIso,
              staff: false,
            },
          ],
        },
        (t) => !t.createdAt.startsWith(yesterday),
        (t) => {
          t.createdAt = yesterdayIso;
          if (t.messages[0]) t.messages[0].at = yesterdayIso;
        },
      )
    ) {
      changed = true;
    }

    // 12. Platform payments (today + yesterday)
    if (
      upsertById(
        state.platformPayments,
        {
          id: "pb_live_today",
          organizationId: firstOrg.id,
          amount: 49999,
          date: today,
          status: "paid",
          description: "Scale plan · Current cycle",
        },
        (p) => p.date !== today,
        (p) => {
          p.date = today;
        },
      )
    ) {
      changed = true;
    }

    if (
      upsertById(
        state.platformPayments,
        {
          id: "pb_live_yesterday",
          organizationId: secondOrg.id,
          amount: 24999,
          date: yesterday,
          status: "paid",
          description: "Starter plan · Current cycle",
        },
        (p) => p.date !== yesterday,
        (p) => {
          p.date = yesterday;
        },
      )
    ) {
      changed = true;
    }
  }

  // 13. Announcements (today + yesterday)
  if (
    upsertById(
      state.announcements,
      {
        id: "ann_live_today",
        title: "Daily reconciliation sync active",
        body: "Automated bank and invoice reconciliation is running on schedule.",
        audience: "All workspaces",
        createdAt: todayIso,
      },
      (a) => !a.createdAt.startsWith(today),
      (a) => {
        a.createdAt = todayIso;
      },
    )
  ) {
    changed = true;
  }

  if (
    upsertById(
      state.announcements,
      {
        id: "ann_live_yesterday",
        title: "Updated GST report export",
        body: "Monthly GST summaries now include itemized tax breakdowns.",
        audience: "Owners and admins",
        createdAt: yesterdayIso,
      },
      (a) => !a.createdAt.startsWith(yesterday),
      (a) => {
        a.createdAt = yesterdayIso;
      },
    )
  ) {
    changed = true;
  }

  return changed;
}
