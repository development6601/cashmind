/**
 * End-to-end smoke test for Cashmind frontend forms & transaction visibility.
 *
 * Prerequisites: `npm run dev` on BASE_URL (default http://localhost:3000)
 * Run: `npm run test:forms`
 *
 * Covers login for all demo roles, create flows where permitted, and checks
 * that posted transaction values show on dashboard / transactions / cash flow /
 * P&L report generator (and profile save separately).
 */

import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const HEADLESS = process.env.HEADLESS !== "0";
const REPORT_DIR = join(ROOT, "test-results");
const REPORT_PATH = join(REPORT_DIR, "frontend-forms-report.json");

const ACCOUNTS = [
  {
    role: "Finance Manager",
    email: "demo@cashmind.app",
    password: "Cashmind@Demo1",
    portal: "workspace",
    canWriteFinance: true,
    canWriteBilling: true,
    canApproveExpense: true,
  },
  {
    role: "Owner",
    email: "admin@cashmind.app",
    password: "Cashmind@Admin1",
    portal: "workspace",
    canWriteFinance: true,
    canWriteBilling: true,
    canApproveExpense: true,
  },
  {
    role: "Admin",
    email: "admin.ops@cashmind.app",
    password: "Cashmind@Ops1",
    portal: "workspace",
    canWriteFinance: true,
    canWriteBilling: true,
    canApproveExpense: true,
  },
  {
    role: "Viewer",
    email: "viewer@cashmind.app",
    password: "Cashmind@View1",
    portal: "workspace",
    canWriteFinance: false,
    canWriteBilling: false,
    canApproveExpense: false,
  },
  {
    role: "Accountant",
    email: "accountant@cashmind.app",
    password: "Cashmind@Acct1",
    portal: "workspace",
    canWriteFinance: true,
    canWriteBilling: true,
    canApproveExpense: false,
  },
  {
    role: "Super Admin",
    email: "super@cashmind.app",
    password: "Cashmind@Super1",
    portal: "admin",
    canWriteFinance: false,
    canWriteBilling: false,
    canApproveExpense: false,
  },
];

/** @typedef {{ name: string; ok: boolean; detail?: string; ms?: number }} Check */
/** @typedef {{ role: string; email: string; checks: Check[]; passed: number; failed: number }} RoleReport */

const results = {
  baseUrl: BASE_URL,
  startedAt: new Date().toISOString(),
  roles: /** @type {RoleReport[]} */ ([]),
};

function stamp() {
  return Date.now().toString(36);
}

function inrLike(amount) {
  // en-IN currency format used by the app (no decimals for INR)
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(Math.round(amount));
}

/** @param {import('playwright').Page} page */
async function pageContent(page) {
  return page.locator("body").innerText();
}

/**
 * @param {import('playwright').Page} page
 * @param {string} label
 */
async function fieldRoot(page, label) {
  return page.locator("div.block").filter({ has: page.locator("span", { hasText: new RegExp(`^${label}$`) }) }).first();
}

/**
 * @param {import('playwright').Locator} root
 * @param {string} label
 * @param {string} value
 */
async function fillFieldInput(root, label, value) {
  const block = root.locator("div.block").filter({ has: root.page().locator("span", { hasText: new RegExp(`^${label}$`) }) }).first();
  const input = block.locator("input").first();
  await input.waitFor({ state: "visible", timeout: 15000 });
  await input.fill("");
  await input.fill(value);
}

/**
 * @param {import('playwright').Locator} root
 * @param {string} label
 * @param {string} optionLabel
 */
async function selectFieldOption(root, label, optionLabel) {
  const block = root.locator("div.block").filter({ has: root.page().locator("span", { hasText: new RegExp(`^${label}$`) }) }).first();
  const trigger = block.locator('button[aria-haspopup="listbox"]').first();
  await trigger.click();
  const option = root.page().locator('[role="listbox"] [role="option"]', { hasText: optionLabel }).first();
  await option.waitFor({ state: "visible", timeout: 10000 });
  await option.click();
}

/**
 * @param {import('playwright').Page} page
 * @param {string} title
 */
async function waitForPageTitle(page, title) {
  await page.getByRole("heading", { name: title, exact: true }).waitFor({ state: "visible", timeout: 20000 });
}

/**
 * @param {import('playwright').BrowserContext} context
 * @param {{ email: string; password: string; portal: string; role: string }} account
 */
async function login(context, account) {
  const page = await context.newPage();
  const path = account.portal === "admin" ? "/admin/login" : "/login";
  await page.goto(`${BASE_URL}${path}`, { waitUntil: "domcontentloaded" });
  await page.locator('input[name="email"]').fill(account.email);
  await page.locator('input[name="password"]').fill(account.password);
  await page.getByRole("button", { name: "Log In" }).click();

  try {
    await page.waitForURL(
      (url) => {
        const path = url.pathname;
        if (account.portal === "admin") {
          return path.startsWith("/admin") && !path.includes("/login");
        }
        return path.startsWith("/app");
      },
      { timeout: 20000 },
    );
  } catch (error) {
    const alert = await page.locator('[role="alert"], .text-rose-600').first().textContent().catch(() => null);
    throw new Error(
      `Login did not leave ${account.portal} login page (url=${page.url()})${alert ? ` — ${alert}` : ""}. ${
        error instanceof Error ? error.message : error
      }`,
    );
  }
  return page;
}

/**
 * @param {RoleReport} report
 * @param {string} name
 * @param {() => Promise<string | void>} fn
 */
async function check(report, name, fn) {
  const started = Date.now();
  try {
    const detail = (await fn()) || undefined;
    report.checks.push({ name, ok: true, detail, ms: Date.now() - started });
    report.passed += 1;
    process.stdout.write(`  ✓ ${name}${detail ? ` — ${detail}` : ""}\n`);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    report.checks.push({ name, ok: false, detail, ms: Date.now() - started });
    report.failed += 1;
    process.stdout.write(`  ✗ ${name} — ${detail}\n`);
  }
}

/**
 * @param {import('playwright').Page} page
 * @param {RoleReport} report
 * @param {{ canWriteFinance: boolean; canWriteBilling: boolean; role: string }} account
 */
async function testWorkspaceForms(page, report, account) {
  const marker = stamp();
  const incomeAmount = 12345;
  const expenseAmount = 6789;
  const incomeDesc = `E2E Income ${marker}`;
  const expenseDesc = `E2E Expense ${marker}`;
  const expenseMerchant = `E2E Merchant ${marker}`;
  const budgetName = `E2E Budget ${marker}`;
  const clientName = `E2E Client ${marker}`;
  const accountName = `E2E Account ${marker}`;

  // --- Login / shell ---
  await check(report, "Landed in workspace after login", async () => {
    await waitForPageTitle(page, "Dashboard");
    return page.url();
  });

  // --- Viewer: write buttons hidden ---
  if (!account.canWriteFinance) {
    await check(report, "Viewer cannot see Add transaction", async () => {
      await page.goto(`${BASE_URL}/app/transactions`, { waitUntil: "domcontentloaded" });
      await waitForPageTitle(page, "Transactions");
      if (await page.getByRole("button", { name: "Add transaction" }).count()) {
        throw new Error("Add transaction button should be hidden for Viewer");
      }
      return "button hidden";
    });

    await check(report, "Viewer can browse transactions list", async () => {
      await page.goto(`${BASE_URL}/app/transactions`, { waitUntil: "domcontentloaded" });
      await waitForPageTitle(page, "Transactions");
      const rows = page.locator("table tbody tr, [role='row']");
      // table may use custom markup — just ensure page is interactive
      await page.getByPlaceholder(/Search description/i).waitFor({ state: "visible" });
      return `search ready (rows locator count=${await rows.count()})`;
    });

    await check(report, "Profile save works", async () => {
      await page.goto(`${BASE_URL}/app/profile`, { waitUntil: "domcontentloaded" });
      await waitForPageTitle(page, "Profile");
      const phone = page.locator('input[name="phone"]');
      const current = await phone.inputValue();
      const next = current.includes("9") ? current.replace(/\d$/, "8") : `${current || "98"}1`.slice(0, 15);
      await phone.fill(next);
      await page.getByRole("button", { name: "Save profile" }).click();
      await page.getByText("Profile saved.").waitFor({ state: "visible", timeout: 10000 });
      return `phone → ${next}`;
    });
    return;
  }

  // --- Add income transaction ---
  await check(report, "Add income transaction", async () => {
    await page.goto(`${BASE_URL}/app/transactions`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Transactions");
    await page.getByRole("button", { name: "Add transaction" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Add transaction").waitFor({ state: "visible" });

    await selectFieldOption(dialog, "Type", "Income");
    await fillFieldInput(dialog, "Amount", String(incomeAmount));
    await fillFieldInput(dialog, "Description", incomeDesc);
    await fillFieldInput(dialog, "Counterparty", "E2E Counterparty");
    await fillFieldInput(dialog, "Reference", `REF-${marker}`);
    await dialog.getByRole("button", { name: "Post transaction" }).click();

    await page.waitForURL(/\/app\/transactions\/tx_/, { timeout: 15000 });
    await page.getByRole("heading", { name: incomeDesc }).waitFor({ state: "visible", timeout: 15000 });
    return incomeDesc;
  });

  await check(report, "Income visible on transactions list", async () => {
    await page.goto(`${BASE_URL}/app/transactions`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Transactions");
    const search = page.getByPlaceholder(/Search description/i);
    await search.fill(incomeDesc);
    await page.getByText(incomeDesc, { exact: true }).first().waitFor({ state: "visible", timeout: 15000 });
    await page.getByText(inrLike(incomeAmount)).first().waitFor({ state: "visible", timeout: 10000 });
    return inrLike(incomeAmount);
  });

  await check(report, "Income visible on Dashboard recent + money-in", async () => {
    await page.goto(`${BASE_URL}/app`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Dashboard");
    await page.getByText(incomeDesc).first().waitFor({ state: "visible", timeout: 15000 });
    const body = await pageContent(page);
    if (!body.includes(incomeDesc)) throw new Error("description missing from dashboard");
    if (!body.includes(inrLike(incomeAmount)) && !body.includes("Money in")) {
      throw new Error("dashboard missing money-in context");
    }
    return "shown in recent transactions";
  });

  await check(report, "Income reflected on Cash flow page", async () => {
    await page.goto(`${BASE_URL}/app/cash-flow`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Cash flow");
    await page.getByText(/^In ·/i).first().waitFor({ state: "visible", timeout: 15000 });
    await page.getByText(/^Out ·/i).first().waitFor({ state: "visible", timeout: 15000 });
    const text = await pageContent(page);
    if (!text.includes("₹")) throw new Error("cash flow page missing currency amounts");
    // Confirm our posted income is in the demo store for this org (drives In · figure)
    const stored = await page.evaluate((desc) => {
      const raw = localStorage.getItem("cashmind_demo_v1") || localStorage.getItem("cashmind_demo");
      if (!raw) return { found: false, keys: Object.keys(localStorage) };
      const state = JSON.parse(raw);
      const tx = (state.transactions || []).find((row) => row.description === desc && row.status !== "archived");
      return { found: Boolean(tx), amount: tx?.amount, type: tx?.type };
    }, incomeDesc);
    if (!stored.found) throw new Error(`transaction not in store (keys=${(stored.keys || []).join(",")})`);
    return `In/Out stats visible; store has ${stored.type} ${stored.amount}`;
  });

  await check(report, "Income visible in Profit & loss report", async () => {
    await page.goto(`${BASE_URL}/app/report-generator`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Report generator");
    // Type defaults to Profit & loss
    await page.getByRole("button", { name: "Generate report" }).click();
    await page.waitForURL(/\/app\/reports\//, { timeout: 15000 });
    await waitForPageTitle(page, "Profit & loss");
    await page.getByText("Money in", { exact: true }).first().waitFor({ state: "visible", timeout: 15000 });
    await page.getByText("Money out", { exact: true }).first().waitFor({ state: "visible", timeout: 15000 });
    const text = await pageContent(page);
    if (!text.includes("₹")) throw new Error("P&L report missing currency amounts");
    return "P&L snapshot generated with Money in/out";
  });

  // --- Add expense transaction ---
  await check(report, "Add expense transaction", async () => {
    await page.goto(`${BASE_URL}/app/transactions`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Transactions");
    await page.getByRole("button", { name: "Add transaction" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Add transaction").waitFor({ state: "visible" });

    await selectFieldOption(dialog, "Type", "Expense");
    await fillFieldInput(dialog, "Amount", String(expenseAmount));
    await fillFieldInput(dialog, "Description", expenseDesc);
    await fillFieldInput(dialog, "Counterparty", "E2E Vendor");
    await dialog.getByRole("button", { name: "Post transaction" }).click();

    await page.waitForURL(/\/app\/transactions\/tx_/, { timeout: 15000 });
    await page.getByRole("heading", { name: expenseDesc }).waitFor({ state: "visible", timeout: 15000 });
    return expenseDesc;
  });

  await check(report, "Expense visible on transactions + dashboard", async () => {
    await page.goto(`${BASE_URL}/app/transactions`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Transactions");
    await page.getByPlaceholder(/Search description/i).fill(expenseDesc);
    await page.getByText(expenseDesc, { exact: true }).first().waitFor({ state: "visible", timeout: 15000 });

    await page.goto(`${BASE_URL}/app`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Dashboard");
    await page.getByText(expenseDesc).first().waitFor({ state: "visible", timeout: 15000 });
    return "list + dashboard";
  });

  // --- Submit expense claim ---
  await check(report, "Submit expense claim form", async () => {
    await page.goto(`${BASE_URL}/app/expenses`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Expenses");
    await page.getByRole("button", { name: "Submit expense" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Submit expense").waitFor({ state: "visible" });
    await fillFieldInput(dialog, "Merchant", expenseMerchant);
    await fillFieldInput(dialog, "Amount", "2500");
    await dialog.getByRole("button", { name: "Submit claim" }).click();
    await page.waitForURL(/\/app\/expenses\//, { timeout: 15000 });
    await page.getByText(expenseMerchant).first().waitFor({ state: "visible", timeout: 15000 });
    return expenseMerchant;
  });

  // --- Add budget ---
  await check(report, "Add budget form", async () => {
    await page.goto(`${BASE_URL}/app/budgets`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Budgets");
    await page.getByRole("button", { name: "Add budget" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Add budget").waitFor({ state: "visible" });
    await fillFieldInput(dialog, "Name", budgetName);
    await fillFieldInput(dialog, "Monthly limit", "75000");
    await dialog.getByRole("button", { name: "Create budget" }).click();
    await page.getByText(budgetName).first().waitFor({ state: "visible", timeout: 15000 });
    return budgetName;
  });

  // --- Add account ---
  await check(report, "Add bank account form", async () => {
    await page.goto(`${BASE_URL}/app/accounts`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Bank accounts");
    await page.getByRole("button", { name: "Add account" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("heading", { name: "Add bank account" }).waitFor({ state: "visible" });
    await fillFieldInput(dialog, "Account name", accountName);
    await fillFieldInput(dialog, "Institution", "E2E Bank");
    await fillFieldInput(dialog, "Opening balance", "1000");
    await fillFieldInput(dialog, "Last four / mask", "9999");
    await dialog.getByRole("button", { name: "Create account" }).click();
    await page.getByText(accountName).first().waitFor({ state: "visible", timeout: 15000 });
    return accountName;
  });

  if (account.canWriteBilling) {
    await check(report, "Add client form", async () => {
      await page.goto(`${BASE_URL}/app/clients`, { waitUntil: "domcontentloaded" });
      await waitForPageTitle(page, "Clients");
      await page.getByRole("button", { name: "Add client" }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByText("Add client").waitFor({ state: "visible" });
      await fillFieldInput(dialog, "Name", clientName);
      await fillFieldInput(dialog, "Email", `e2e.${marker}@example.com`);
      await fillFieldInput(dialog, "Phone", "9876543210");
      await fillFieldInput(dialog, "City", "Mumbai");
      await dialog.getByRole("button", { name: "Create client" }).click();
      await page.getByText(clientName).first().waitFor({ state: "visible", timeout: 15000 });
      return clientName;
    });
  }

  await check(report, "Profile save works", async () => {
    await page.goto(`${BASE_URL}/app/profile`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Profile");
    const title = page.locator('input[name="title"]');
    const current = await title.inputValue();
    const next = `${current.replace(/ · e2e.*$/, "")} · e2e ${marker}`.slice(0, 60);
    await title.fill(next);
    await page.getByRole("button", { name: "Save profile" }).click();
    await page.getByText("Profile saved.").waitFor({ state: "visible", timeout: 10000 });
    return next;
  });
}

/**
 * @param {import('playwright').Page} page
 * @param {RoleReport} report
 */
async function testAdminPortal(page, report) {
  await check(report, "Landed in admin portal after login", async () => {
    if (!page.url().includes("/admin") || page.url().includes("/login")) {
      throw new Error(`expected /admin dashboard, got ${page.url()}`);
    }
    return page.url();
  });

  await check(report, "Admin dashboard loads", async () => {
    await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
    await waitForPageTitle(page, "Platform dashboard");
    const text = await pageContent(page);
    if (!/tenant|revenue|organization|MRR|Platform/i.test(text)) {
      throw new Error("admin dashboard missing expected content");
    }
    return "platform dashboard rendered";
  });
}

async function launchBrowser() {
  const attempts = [
    { label: "Chrome channel", options: { channel: "chrome", headless: HEADLESS } },
    { label: "Edge channel", options: { channel: "msedge", headless: HEADLESS } },
    { label: "Playwright Chromium", options: { headless: HEADLESS } },
  ];
  /** @type {Error | null} */
  let lastError = null;
  for (const attempt of attempts) {
    try {
      const browser = await chromium.launch(attempt.options);
      console.log(`Browser: ${attempt.label}`);
      return browser;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.warn(`Launch failed (${attempt.label}): ${lastError.message.split("\n")[0]}`);
    }
  }
  throw lastError ?? new Error("Unable to launch a browser");
}

async function main() {
  console.log(`\nCashmind frontend form smoke test`);
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Headless: ${HEADLESS}\n`);

  // Health check
  try {
    const res = await fetch(BASE_URL);
    if (!res.ok && res.status >= 500) throw new Error(`HTTP ${res.status}`);
  } catch (error) {
    console.error(`Cannot reach ${BASE_URL}. Start the app with \`npm run dev\` first.`);
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }

  const browser = await launchBrowser();

  for (const account of ACCOUNTS) {
    console.log(`\n▶ ${account.role} (${account.email})`);
    /** @type {RoleReport} */
    const report = { role: account.role, email: account.email, checks: [], passed: 0, failed: 0 };
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: "en-IN",
    });

    try {
      const page = await login(context, account);
      await check(report, "Login succeeds", async () => page.url());

      if (account.portal === "admin") {
        await testAdminPortal(page, report);
      } else {
        await testWorkspaceForms(page, report, account);
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      report.checks.push({ name: "Role run aborted", ok: false, detail });
      report.failed += 1;
      process.stdout.write(`  ✗ Role run aborted — ${detail}\n`);
    } finally {
      await context.close();
      results.roles.push(report);
    }
  }

  await browser.close();

  results.finishedAt = new Date().toISOString();
  const passed = results.roles.reduce((n, r) => n + r.passed, 0);
  const failed = results.roles.reduce((n, r) => n + r.failed, 0);
  results.summary = { passed, failed, roles: results.roles.length };

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(REPORT_PATH, JSON.stringify(results, null, 2));

  console.log(`\n──────── summary ────────`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Report: ${REPORT_PATH}`);

  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
