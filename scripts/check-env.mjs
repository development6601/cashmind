import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");

/** Required to boot the app. Optional flags must not block startup. */
const REQUIRED = [
  "NEXT_PUBLIC_APP_NAME",
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_DEMO_EMAIL",
  "NEXT_PUBLIC_DEMO_PASSWORD",
  "NEXT_PUBLIC_ADMIN_EMAIL",
  "NEXT_PUBLIC_ADMIN_PASSWORD",
];

/** Documented optional keys — missing is fine. */
const OPTIONAL = ["NEXT_PUBLIC_SHOW_DEMO_2FA_CODE", "NEXT_PUBLIC_SPLINE_SCENE"];

function parseEnvFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const values = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function fail(message) {
  console.error("\n[env] Cashmind will not start.\n");
  console.error(message);
  console.error("\nCopy .env.example → .env.local and fill every required value.\n");
  process.exit(1);
}

if (!fs.existsSync(envPath)) {
  fail("Missing .env.local — required environment file was not found.");
}

const env = parseEnvFile(envPath);
const missing = REQUIRED.filter((key) => !env[key] || !String(env[key]).trim());

if (missing.length) {
  fail(
    [
      "Missing required environment variables in .env.local:",
      ...missing.map((key) => `  - ${key}`),
      "",
      `Optional (not required to start): ${OPTIONAL.join(", ")}`,
    ].join("\n"),
  );
}

console.log("[env] Required .env.local variables OK.");
