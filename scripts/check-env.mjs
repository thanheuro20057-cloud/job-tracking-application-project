#!/usr/bin/env node
/**
 * Pre-flight environment check, wired to `predev` and `prebuild`.
 *
 * Catches the single most common way this app breaks — a missing or
 * placeholder .env.local — at the moment you start the server, with a message
 * that says exactly what to do. Without it the failure surfaces much later as
 * an opaque "NetworkError when attempting to fetch resource" in the browser.
 *
 * On `dev` it scaffolds .env.local from the example and warns (exit 0) so the
 * server still starts and can render the /setup page. On `build` it exits 1,
 * because shipping a build that cannot reach its database is never wanted.
 */

import { existsSync, readFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(projectRoot, ".env.local");
const examplePath = join(projectRoot, ".env.local.example");

const REQUIRED = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];
const PLACEHOLDERS = new Set([
  "https://your-project-ref.supabase.co",
  "your-anon-key-here",
  "",
]);

const isBuild = process.argv.includes("--strict") || process.env.npm_lifecycle_event === "prebuild";

// Colour only when stderr is a TTY, so CI and piped logs stay clean.
const paint = (code) => (text) =>
  process.stderr.isTTY ? `[${code}m${text}[0m` : text;
const bold = paint(1);
const red = paint(31);
const yellow = paint(33);
const green = paint(32);

function parseEnvFile(path) {
  if (!existsSync(path)) return null;
  const values = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed
      .slice(separator + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    values[key] = value;
  }
  return values;
}

// Values injected by the hosting platform (Vercel, CI) take precedence over the file.
const fromFile = parseEnvFile(envPath) ?? {};
const resolved = Object.fromEntries(
  REQUIRED.map((key) => [key, (process.env[key] ?? fromFile[key] ?? "").trim()])
);

const missing = REQUIRED.filter((key) => PLACEHOLDERS.has(resolved[key]));

if (missing.length === 0) {
  console.log(green("✓ Supabase environment variables look good."));
  process.exit(0);
}

const fileExisted = existsSync(envPath);
if (!fileExisted && existsSync(examplePath)) {
  copyFileSync(examplePath, envPath);
}

const banner = isBuild ? red("BUILD BLOCKED") : yellow("SETUP REQUIRED");

console.error("");
console.error(`  ${bold(banner)}: Supabase is not configured.`);
console.error("");
for (const key of missing) {
  const reason = fromFile[key] === undefined ? "not set" : "still the example value";
  console.error(`    ${red("✗")} ${bold(key)} — ${reason}`);
}
console.error("");
console.error(`  Fix it in 3 steps:`);
console.error("");
console.error(
  `    1. Open ${bold(".env.local")}${fileExisted ? "" : "  (just created for you from .env.local.example)"}`
);
console.error(`    2. Fill both values from Supabase → Project Settings → API:`);
console.error(`         https://supabase.com/dashboard/project/_/settings/api`);
console.error(`    3. Restart the server — Next.js reads .env.local only at startup.`);
console.error("");
console.error(`  Also run ${bold("supabase/schema.sql")} in the Supabase SQL editor once.`);
console.error("");

if (isBuild) {
  console.error(
    `  On Vercel, set these under Project Settings → Environment Variables instead.`
  );
  console.error("");
  process.exit(1);
}

console.error(
  `  ${yellow("Starting anyway")} — the app will show a setup page at /setup until this is fixed.`
);
console.error("");
process.exit(0);
