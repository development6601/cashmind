const fs = require("fs");
const path = require("path");
const demoPath = path.join(__dirname, "..", "src", "data", "demo.json");
const d = JSON.parse(fs.readFileSync(demoPath, "utf8"));
const now = new Date().toISOString();

const keepPlans = {
  org_nova_001: [
    {
      id: "acc_nova_hdfc",
      organizationId: "org_nova_001",
      name: "Operating current",
      institution: "HDFC Bank",
      mask: "4421",
      kind: "operating",
      balance: 3240000,
      currency: "INR",
      country: "IN",
      ifsc: "HDFC0001234",
      status: "active",
      lastSyncedAt: now,
    },
    {
      id: "acc_nova_rzp",
      organizationId: "org_nova_001",
      name: "Collections",
      institution: "Razorpay",
      mask: "2204",
      kind: "collections",
      balance: 408200,
      currency: "INR",
      country: "IN",
      status: "active",
      lastSyncedAt: now,
    },
    {
      id: "acc_nova_chase",
      organizationId: "org_nova_001",
      name: "US operating",
      institution: "Chase Business",
      mask: "8812",
      kind: "operating",
      balance: 84250.75,
      currency: "USD",
      country: "US",
      swift: "CHASUS33",
      status: "active",
      lastSyncedAt: now,
    },
  ],
  org_harbor_002: [
    {
      id: "acc_harbor_sbi",
      organizationId: "org_harbor_002",
      name: "Operating",
      institution: "SBI",
      mask: "1102",
      kind: "operating",
      balance: 890000,
      currency: "INR",
      country: "IN",
      ifsc: "SBIN0002211",
      status: "active",
      lastSyncedAt: now,
    },
    {
      id: "acc_harbor_barclays",
      organizationId: "org_harbor_002",
      name: "UK client receipts",
      institution: "Barclays",
      mask: "4490",
      kind: "collections",
      balance: 12640.5,
      currency: "GBP",
      country: "GB",
      swift: "BARCGB22",
      status: "active",
      lastSyncedAt: now,
    },
  ],
  org_kites_003: [
    {
      id: "acc_kite_hdfc",
      organizationId: "org_kites_003",
      name: "Operating",
      institution: "HDFC Bank",
      mask: "3301",
      kind: "operating",
      balance: 640000,
      currency: "INR",
      country: "IN",
      ifsc: "HDFC0007788",
      status: "active",
      lastSyncedAt: now,
    },
    {
      id: "acc_kite_dbs",
      organizationId: "org_kites_003",
      name: "APAC settlement",
      institution: "DBS Bank",
      mask: "5520",
      kind: "collections",
      balance: 48200,
      currency: "SGD",
      country: "SG",
      swift: "DBSSSGSG",
      status: "active",
      lastSyncedAt: now,
    },
  ],
  org_lumen_004: [
    {
      id: "acc_lumen_axis",
      organizationId: "org_lumen_004",
      name: "Operating",
      institution: "Axis Bank",
      mask: "7781",
      kind: "operating",
      balance: 1120000,
      currency: "INR",
      country: "IN",
      ifsc: "UTIB0000911",
      status: "active",
      lastSyncedAt: now,
    },
    {
      id: "acc_lumen_citi",
      organizationId: "org_lumen_004",
      name: "USD receivables",
      institution: "Citibank",
      mask: "6044",
      kind: "collections",
      balance: 31890.2,
      currency: "USD",
      country: "US",
      swift: "CITIUS33",
      status: "active",
      lastSyncedAt: now,
    },
  ],
  org_pebble_005: [
    {
      id: "acc_pebble_icici",
      organizationId: "org_pebble_005",
      name: "Operating",
      institution: "ICICI Bank",
      mask: "9910",
      kind: "operating",
      balance: 520000,
      currency: "INR",
      country: "IN",
      ifsc: "ICIC0004412",
      status: "active",
      lastSyncedAt: now,
    },
    {
      id: "acc_pebble_rzp",
      organizationId: "org_pebble_005",
      name: "Collections",
      institution: "Razorpay",
      mask: "2209",
      kind: "collections",
      balance: 188400,
      currency: "INR",
      country: "IN",
      status: "active",
      lastSyncedAt: now,
    },
    {
      id: "acc_pebble_wise",
      organizationId: "org_pebble_005",
      name: "EUR borderless",
      institution: "Wise Business",
      mask: "7731",
      kind: "operating",
      balance: 15420.85,
      currency: "EUR",
      country: "EU",
      swift: "TRWIBEB1",
      status: "active",
      lastSyncedAt: now,
    },
  ],
};

const newAccounts = Object.values(keepPlans).flat();
const keepIds = new Set(newAccounts.map((a) => a.id));
const fallbackByOrg = Object.fromEntries(
  Object.entries(keepPlans).map(([orgId, accounts]) => [orgId, accounts.map((a) => a.id)]),
);

let remapped = 0;
const counters = {};
for (const tx of d.transactions) {
  if (keepIds.has(tx.accountId)) continue;
  const pool = fallbackByOrg[tx.organizationId] || [];
  if (!pool.length) continue;
  const i = counters[tx.organizationId] || 0;
  tx.accountId = pool[i % pool.length];
  counters[tx.organizationId] = i + 1;
  remapped += 1;
}

const intlSamples = [
  {
    id: "txn_nova_usd_01",
    organizationId: "org_nova_001",
    accountId: "acc_nova_chase",
    date: "2026-11-28",
    description: "US marketplace payout",
    type: "income",
    amount: 4820.5,
    category: "Revenue",
    counterparty: "Shopify US",
    reference: "ACH-88421",
    status: "posted",
  },
  {
    id: "txn_nova_usd_02",
    organizationId: "org_nova_001",
    accountId: "acc_nova_chase",
    date: "2026-11-18",
    description: "AWS US billing",
    type: "expense",
    amount: 1260.4,
    category: "Software",
    counterparty: "Amazon Web Services",
    reference: "INV-AWS-119",
    status: "posted",
  },
  {
    id: "txn_harbor_gbp_01",
    organizationId: "org_harbor_002",
    accountId: "acc_harbor_barclays",
    date: "2026-11-22",
    description: "UK retainer collection",
    type: "income",
    amount: 3200,
    category: "Revenue",
    counterparty: "Northbridge Ltd",
    status: "posted",
  },
  {
    id: "txn_pebble_eur_01",
    organizationId: "org_pebble_005",
    accountId: "acc_pebble_wise",
    date: "2026-11-20",
    description: "EU license renewal",
    type: "expense",
    amount: 890.25,
    category: "Software",
    counterparty: "Notion EU",
    status: "posted",
  },
];

const existingTxIds = new Set(d.transactions.map((t) => t.id));
for (const sample of intlSamples) {
  if (!existingTxIds.has(sample.id)) d.transactions.unshift(sample);
}

d.accounts = newAccounts;
d.schemaVersion = (d.schemaVersion || 4) + 1;
d.note = "Lean bank accounts (2-3 per workspace) with INR and international currencies.";
fs.writeFileSync(demoPath, JSON.stringify(d, null, 2));
console.log(
  JSON.stringify(
    {
      schema: d.schemaVersion,
      accounts: d.accounts.length,
      remapped,
      byOrg: Object.fromEntries(
        Object.keys(keepPlans).map((id) => [
          id,
          d.accounts.filter((a) => a.organizationId === id).map((a) => `${a.institution} ${a.currency}`),
        ]),
      ),
    },
    null,
    2,
  ),
);
